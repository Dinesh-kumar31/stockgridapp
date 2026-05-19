import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiCreated } from "@/lib/api/response"

const createProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sku: z.string().min(1, "SKU is required"),
  categoryId: z.string().uuid("Invalid category"),
  price: z.number().min(0, "Price must be positive"),
  costPrice: z.number().min(0).optional().default(0),
  stockQty: z.number().int().min(0).optional().default(0),
  lowStockThreshold: z.number().int().min(0).optional().default(10),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
})

// GET /api/products — List products with optional filters
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search") || ""
    const categoryId = searchParams.get("categoryId")
    const activeOnly = searchParams.get("active") === "true"

    const where: Record<string, unknown> = {}
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ]
    }
    if (categoryId) where.categoryId = categoryId
    if (activeOnly) where.isActive = true

    const products = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: { createdAt: "desc" },
    })

    return apiSuccess(products)
  } catch (error) {
    return handleApiError(error)
  }
}

// POST /api/products — Create product
export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const data = createProductSchema.parse(body)

    const product = await prisma.product.create({
      data,
      include: { category: true },
    })

    return apiCreated(product)
  } catch (error) {
    return handleApiError(error)
  }
}
