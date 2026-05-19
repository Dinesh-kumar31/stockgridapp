import { NextRequest } from "next/server"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

// GET /api/inventory/movements — Stock movement history
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const { searchParams } = new URL(request.url)
    const productId = searchParams.get("productId")
    const type = searchParams.get("type")
    const limit = Math.min(Number(searchParams.get("limit")) || 50, 200)

    const where: Record<string, unknown> = {}
    if (productId) where.productId = productId
    if (type) where.type = type

    const movements = await prisma.stockMovement.findMany({
      where,
      include: {
        product: { select: { name: true, sku: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    })

    return apiSuccess(movements)
  } catch (error) {
    return handleApiError(error)
  }
}
