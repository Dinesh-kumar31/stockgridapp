import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiCreated } from "@/lib/api/response"

const createInvoiceSchema = z.object({
  orderId: z.string().uuid("Invalid order"),
  taxRate: z.number().min(0).max(100).optional().default(0),
  dueDate: z.string().datetime().nullable().optional(),
})

// GET /api/invoices — List invoices
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const customerId = searchParams.get("customerId")

    const where: Record<string, unknown> = {}
    if (status) where.status = status
    if (customerId) where.customerId = customerId

    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        customer: { select: { name: true, phone: true } },
        order: { select: { orderNumber: true } },
        payments: { select: { amount: true, method: true, paidAt: true } },
      },
      orderBy: { createdAt: "desc" },
    })

    return apiSuccess(invoices)
  } catch (error) {
    return handleApiError(error)
  }
}

// POST /api/invoices — Generate invoice from order
export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const { orderId, taxRate, dueDate } = createInvoiceSchema.parse(body)

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { customer: true },
    })

    if (!order) throw new ApiError("Order not found", 404)
    if (order.status === "DRAFT") {
      throw new ApiError("Cannot invoice a draft order", 400)
    }

    // Generate invoice number: INV-YYYY-NNNN
    const year = new Date().getFullYear()
    const lastInvoice = await prisma.invoice.findFirst({
      where: { invoiceNumber: { startsWith: `INV-${year}` } },
      orderBy: { createdAt: "desc" },
      select: { invoiceNumber: true },
    })
    const nextNum = lastInvoice
      ? parseInt(lastInvoice.invoiceNumber.split("-")[2]) + 1
      : 1
    const invoiceNumber = `INV-${year}-${String(nextNum).padStart(4, "0")}`

    // Calculate amounts
    const subtotal = Number(order.subtotal)
    const taxAmount = (subtotal * taxRate) / 100
    const total = subtotal - Number(order.discountAmount) + taxAmount

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber,
        orderId,
        customerId: order.customerId,
        subtotal: order.subtotal,
        taxRate,
        taxAmount,
        total,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
      include: {
        customer: true,
        order: { select: { orderNumber: true } },
      },
    })

    return apiCreated(invoice)
  } catch (error) {
    return handleApiError(error)
  }
}
