import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

const updateStatusSchema = z.object({
  status: z.enum(["DRAFT", "CONFIRMED", "DELIVERED", "CANCELLED"]),
})

// GET /api/orders/[id] — Get order with items
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        user: { select: { name: true } },
        items: { include: { product: { select: { name: true, sku: true, imageUrl: true } } } },
        invoices: {
          include: { payments: true },
        },
      },
    })

    if (!order) throw new ApiError("Order not found", 404)

    return apiSuccess(order)
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/orders/[id] — Update order status (with stock deduction on CONFIRMED)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const { status } = updateStatusSchema.parse(body)

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    })

    if (!order) throw new ApiError("Order not found", 404)

    // Validate status transitions
    const validTransitions: Record<string, string[]> = {
      DRAFT: ["CONFIRMED", "CANCELLED"],
      CONFIRMED: ["DELIVERED", "CANCELLED"],
      DELIVERED: [],
      CANCELLED: [],
    }

    if (!validTransitions[order.status]?.includes(status)) {
      throw new ApiError(
        `Cannot change status from ${order.status} to ${status}`,
        400
      )
    }

    // If confirming, deduct stock and auto-generate invoice
    if (status === "CONFIRMED" && order.status === "DRAFT") {
      await prisma.$transaction(async (tx) => {
        for (const item of order.items) {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
            select: { stockQty: true, name: true },
          })
          if (!product || product.stockQty < item.quantity) {
            throw new ApiError(
              `Insufficient stock for ${product?.name || "product"}`,
              400
            )
          }

          await tx.product.update({
            where: { id: item.productId },
            data: { stockQty: { decrement: item.quantity } },
          })

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              type: "OUT",
              quantity: -item.quantity,
              reason: "SALE",
              referenceId: order.id,
              createdBy: payload.userId,
            },
          })
        }

        await tx.order.update({ where: { id }, data: { status } })

        // Auto-generate invoice for confirmed order
        const year = new Date().getFullYear()
        const lastInvoice = await tx.invoice.findFirst({
          where: { invoiceNumber: { startsWith: `INV-${year}` } },
          orderBy: { createdAt: "desc" },
          select: { invoiceNumber: true },
        })
        const nextNum = lastInvoice
          ? parseInt(lastInvoice.invoiceNumber.split("-")[2]) + 1
          : 1
        const invoiceNumber = `INV-${year}-${String(nextNum).padStart(4, "0")}`

        await tx.invoice.create({
          data: {
            invoiceNumber,
            orderId: id,
            customerId: order.customerId,
            subtotal: order.subtotal,
            taxRate: Number(order.subtotal) > 0
              ? (Number(order.taxAmount) / Number(order.subtotal)) * 100
              : 0,
            taxAmount: order.taxAmount,
            total: order.total,
            dueDate: null,
          },
        })

        // Increment customer outstanding balance
        await tx.customer.update({
          where: { id: order.customerId },
          data: { balance: { increment: Number(order.total) } },
        })
      })
    } else if (status === "CANCELLED" && order.status === "CONFIRMED") {
      // Cancelling a confirmed order — reverse stock, delete invoice, restore balance
      await prisma.$transaction(async (tx) => {
        // Restore stock for each item
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQty: { increment: item.quantity } },
          })

          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              type: "IN",
              quantity: item.quantity,
              reason: "RETURN",
              referenceId: order.id,
              createdBy: payload.userId,
            },
          })
        }

        // Delete payments and invoice linked to this order
        const invoices = await tx.invoice.findMany({
          where: { orderId: id },
          include: { payments: true },
        })

        for (const invoice of invoices) {
          // Delete all payments on this invoice
          if (invoice.payments.length > 0) {
            await tx.payment.deleteMany({ where: { invoiceId: invoice.id } })
          }
          await tx.invoice.delete({ where: { id: invoice.id } })
        }

        // Decrement customer outstanding balance
        await tx.customer.update({
          where: { id: order.customerId },
          data: { balance: { decrement: Number(order.total) } },
        })

        await tx.order.update({ where: { id }, data: { status: "CANCELLED" } })
      })
    } else {
      await prisma.order.update({ where: { id }, data: { status } })
    }

    const updated = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        items: { include: { product: { select: { name: true } } } },
      },
    })

    return apiSuccess(updated)
  } catch (error) {
    return handleApiError(error)
  }
}
