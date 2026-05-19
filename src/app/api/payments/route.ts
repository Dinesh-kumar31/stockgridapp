import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiCreated } from "@/lib/api/response"

const createPaymentSchema = z.object({
  invoiceId: z.string().uuid("Invalid invoice"),
  amount: z.number().min(0.01, "Amount must be positive"),
  method: z.enum(["CASH", "UPI", "CARD", "BANK_TRANSFER"]),
  reference: z.string().optional().default(""),
})

// GET /api/payments — List payments
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const { searchParams } = new URL(request.url)
    const invoiceId = searchParams.get("invoiceId")
    const method = searchParams.get("method")

    const where: Record<string, unknown> = {}
    if (invoiceId) where.invoiceId = invoiceId
    if (method) where.method = method

    const payments = await prisma.payment.findMany({
      where,
      include: {
        invoice: {
          select: {
            invoiceNumber: true,
            total: true,
            customer: { select: { name: true } },
          },
        },
        user: { select: { name: true } },
      },
      orderBy: { paidAt: "desc" },
    })

    return apiSuccess(payments)
  } catch (error) {
    return handleApiError(error)
  }
}

// POST /api/payments — Record a payment against an invoice
export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const { invoiceId, amount, method, reference } =
      createPaymentSchema.parse(body)

    // Get invoice and validate
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { payments: true, customer: true },
    })

    if (!invoice) throw new ApiError("Invoice not found", 404)
    if (invoice.status === "PAID") {
      throw new ApiError("Invoice is already fully paid", 400)
    }

    // Calculate remaining balance
    const totalPaid = invoice.payments.reduce(
      (sum, p) => sum + Number(p.amount),
      0
    )
    const remaining = Number(invoice.total) - totalPaid
    if (amount > remaining) {
      throw new ApiError(
        `Payment exceeds remaining balance of ${remaining.toFixed(2)}`,
        400
      )
    }

    // Create payment and update invoice status
    const newTotalPaid = totalPaid + amount
    const newStatus =
      newTotalPaid >= Number(invoice.total) ? "PAID" : "PARTIAL"

    const [payment] = await prisma.$transaction([
      prisma.payment.create({
        data: {
          invoiceId,
          amount,
          method,
          reference,
          createdBy: payload.userId,
        },
        include: {
          invoice: { select: { invoiceNumber: true } },
          user: { select: { name: true } },
        },
      }),
      prisma.invoice.update({
        where: { id: invoiceId },
        data: { status: newStatus },
      }),
      // Update customer balance (reduce outstanding)
      prisma.customer.update({
        where: { id: invoice.customerId },
        data: { balance: { decrement: amount } },
      }),
    ])

    return apiCreated(payment)
  } catch (error) {
    return handleApiError(error)
  }
}
