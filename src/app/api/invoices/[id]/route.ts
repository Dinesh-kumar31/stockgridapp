import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

const updateInvoiceSchema = z.object({
  status: z.enum(["UNPAID", "PARTIAL", "PAID"]).optional(),
  dueDate: z.string().datetime().nullable().optional(),
})

// GET /api/invoices/[id] — Get invoice with payments
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        order: {
          include: {
            items: { include: { product: { select: { name: true, sku: true } } } },
          },
        },
        payments: {
          include: { user: { select: { name: true } } },
          orderBy: { paidAt: "desc" },
        },
      },
    })

    if (!invoice) throw new ApiError("Invoice not found", 404)

    return apiSuccess(invoice)
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/invoices/[id] — Update invoice status (with payment/balance sync)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const data = updateInvoiceSchema.parse(body)

    const invoice = await prisma.invoice.findUnique({
      where: { id },
      include: { payments: true },
    })
    if (!invoice) throw new ApiError("Invoice not found", 404)

    // If marking as PAID, record the remaining amount as a payment and update customer balance
    if (data.status === "PAID" && invoice.status !== "PAID") {
      const totalPaid = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0)
      const remaining = Number(invoice.total) - totalPaid

      await prisma.$transaction(async (tx) => {
        // Record payment for the remaining amount (if any)
        if (remaining > 0) {
          await tx.payment.create({
            data: {
              invoiceId: id,
              amount: remaining,
              method: "CASH",
              reference: "Marked as paid",
              createdBy: payload.userId,
            },
          })

          // Decrement customer outstanding balance
          await tx.customer.update({
            where: { id: invoice.customerId },
            data: { balance: { decrement: remaining } },
          })
        }

        await tx.invoice.update({
          where: { id },
          data: { status: "PAID" },
        })
      })
    } else if (data.status === "UNPAID" && invoice.status === "PAID") {
      // Reverting to UNPAID — reverse the last "Marked as paid" payment
      const markedPayment = invoice.payments.find((p) => p.reference === "Marked as paid")
      if (markedPayment) {
        await prisma.$transaction(async (tx) => {
          await tx.payment.delete({ where: { id: markedPayment.id } })
          await tx.customer.update({
            where: { id: invoice.customerId },
            data: { balance: { increment: Number(markedPayment.amount) } },
          })
          await tx.invoice.update({
            where: { id },
            data: { status: "UNPAID" },
          })
        })
      } else {
        // No marked payment found — just revert status
        await prisma.invoice.update({
          where: { id },
          data: { status: "UNPAID" },
        })
      }
    } else {
      // Generic status/dueDate update
      await prisma.invoice.update({
        where: { id },
        data: {
          ...(data.status && { status: data.status }),
          ...(data.dueDate !== undefined && {
            dueDate: data.dueDate ? new Date(data.dueDate) : null,
          }),
        },
      })
    }

    const updated = await prisma.invoice.findUnique({
      where: { id },
      include: { customer: true, order: { select: { orderNumber: true } } },
    })

    return apiSuccess(updated)
  } catch (error) {
    return handleApiError(error)
  }
}
