import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiCreated } from "@/lib/api/response"

const adjustStockSchema = z.object({
  productId: z.string().uuid("Invalid product"),
  type: z.enum(["IN", "OUT", "ADJUSTMENT"]),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  reason: z.enum(["PURCHASE", "SALE", "DAMAGE", "RETURN", "MANUAL"]),
  notes: z.string().optional().default(""),
  referenceId: z.string().nullable().optional(),
})

// POST /api/inventory/adjust — Stock in/out/adjustment
export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const { productId, type, quantity, reason, notes, referenceId } =
      adjustStockSchema.parse(body)

    // Calculate stock change: IN adds, OUT/ADJUSTMENT subtracts
    const stockChange = type === "IN" ? quantity : -quantity

    // Use transaction to ensure atomicity
    const [movement, product] = await prisma.$transaction(async (tx) => {
      // Check current stock for OUT operations
      if (type === "OUT" || type === "ADJUSTMENT") {
        const current = await tx.product.findUnique({
          where: { id: productId },
          select: { stockQty: true, name: true },
        })
        if (!current) throw new ApiError("Product not found", 404)
        if (current.stockQty + stockChange < 0) {
          throw new ApiError(
            `Insufficient stock for ${current.name}. Available: ${current.stockQty}`,
            400
          )
        }
      }

      // Create movement record
      const mov = await tx.stockMovement.create({
        data: {
          productId,
          type,
          quantity: stockChange,
          reason,
          notes,
          referenceId: referenceId ?? null,
          createdBy: payload.userId,
        },
      })

      // Update product stock
      const prod = await tx.product.update({
        where: { id: productId },
        data: { stockQty: { increment: stockChange } },
        include: { category: true },
      })

      return [mov, prod]
    })

    return apiCreated({ movement, product })
  } catch (error) {
    return handleApiError(error)
  }
}
