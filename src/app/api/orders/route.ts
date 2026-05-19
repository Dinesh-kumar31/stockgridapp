import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiCreated } from "@/lib/api/response"

const orderItemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1),
  unitPrice: z.number().min(0),
})

const createOrderSchema = z.object({
  customerId: z.string().uuid("Invalid customer"),
  items: z.array(orderItemSchema).min(1, "At least one item required"),
  discountAmount: z.number().min(0).optional().default(0),
  taxAmount: z.number().min(0).optional().default(0),
  notes: z.string().optional().default(""),
  status: z.enum(["DRAFT", "CONFIRMED"]).optional().default("DRAFT"),
})

// GET /api/orders — List orders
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

    const orders = await prisma.order.findMany({
      where,
      include: {
        customer: { select: { name: true, phone: true } },
        items: { include: { product: { select: { name: true } } } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    })

    return apiSuccess(orders)
  } catch (error) {
    return handleApiError(error)
  }
}

// POST /api/orders — Create new order
export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const { customerId, items, discountAmount, taxAmount, notes, status } =
      createOrderSchema.parse(body)

    // Generate next order number
    const lastOrder = await prisma.order.findFirst({
      orderBy: { createdAt: "desc" },
      select: { orderNumber: true },
    })
    const nextNum = lastOrder
      ? parseInt(lastOrder.orderNumber.replace("ORD-", "")) + 1
      : 1
    const orderNumber = `ORD-${String(nextNum).padStart(4, "0")}`

    // Calculate totals
    const subtotal = items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0
    )
    const total = subtotal - discountAmount + taxAmount

    // Create order (and confirm in same transaction if requested)
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          subtotal,
          discountAmount,
          taxAmount,
          total,
          notes,
          createdBy: payload.userId,
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.quantity * item.unitPrice,
            })),
          },
        },
        include: {
          items: true,
        },
      })

      // If confirming immediately, run the full confirmation flow
      if (status === "CONFIRMED") {
        for (const item of created.items) {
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
              referenceId: created.id,
              createdBy: payload.userId,
            },
          })
        }

        await tx.order.update({ where: { id: created.id }, data: { status: "CONFIRMED" } })

        // Auto-generate invoice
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
            orderId: created.id,
            customerId,
            subtotal: created.subtotal,
            taxRate: Number(created.subtotal) > 0
              ? (Number(created.taxAmount) / Number(created.subtotal)) * 100
              : 0,
            taxAmount: created.taxAmount,
            total: created.total,
            dueDate: null,
          },
        })

        // Increment customer outstanding balance
        await tx.customer.update({
          where: { id: customerId },
          data: { balance: { increment: Number(created.total) } },
        })
      }

      return created
    })

    // Re-fetch the final state with relations
    const final = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        customer: true,
        items: { include: { product: { select: { name: true, sku: true } } } },
      },
    })

    return apiCreated(final)
  } catch (error) {
    return handleApiError(error)
  }
}
