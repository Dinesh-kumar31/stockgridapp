import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

const updateCategorySchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
})

// PATCH /api/categories/[id] — Update category
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const data = updateCategorySchema.parse(body)

    const category = await prisma.category.update({
      where: { id },
      data,
    })

    return apiSuccess(category)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/categories/[id] — Delete category (only if no products)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(_request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const productCount = await prisma.product.count({ where: { categoryId: id } })
    if (productCount > 0) {
      throw new ApiError("Cannot delete category with existing products", 400)
    }

    await prisma.category.delete({ where: { id } })

    return Response.json({ success: true }, { status: 200 })
  } catch (error) {
    return handleApiError(error)
  }
}
