import { NextRequest } from "next/server"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

// GET /api/inventory/alerts — Products below low stock threshold
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    // Get all active products and filter those at/below threshold
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: { stockQty: "asc" },
    })

    const alerts = products.filter((p) => p.stockQty <= p.lowStockThreshold)

    return apiSuccess(alerts)
  } catch (error) {
    return handleApiError(error)
  }
}
