import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiCreated } from "@/lib/api/response"

const createCategorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().default(""),
})

// GET /api/categories — List all categories
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const categories = await prisma.category.findMany({
      include: { products: { select: { id: true } } },
      orderBy: { name: "asc" },
    })

    // Add product count to each category
    const result = categories.map((cat) => ({
      ...cat,
      productCount: cat.products.length,
      products: undefined,
    }))

    return apiSuccess(result)
  } catch (error) {
    return handleApiError(error)
  }
}

// POST /api/categories — Create category
export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const data = createCategorySchema.parse(body)

    const category = await prisma.category.create({ data })

    return apiCreated(category)
  } catch (error) {
    return handleApiError(error)
  }
}
