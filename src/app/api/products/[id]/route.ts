import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiDeleted } from "@/lib/api/response"

const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  sku: z.string().min(1).optional(),
  categoryId: z.string().uuid().optional(),
  price: z.number().min(0).optional(),
  costPrice: z.number().min(0).optional(),
  lowStockThreshold: z.number().int().min(0).optional(),
  imageUrl: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
})

// GET /api/products/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const product = await prisma.product.findUnique({
      where: { id },
      include: { category: true },
    })

    if (!product) throw new ApiError("Product not found", 404)

    return apiSuccess(product)
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/products/[id]
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const data = updateProductSchema.parse(body)

    const product = await prisma.product.update({
      where: { id },
      data,
      include: { category: true },
    })

    return apiSuccess(product)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/products/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)
    if (payload.role !== "ADMIN") throw new ApiError("Forbidden", 403)

    // Check if product has been ordered
    const orderCount = await prisma.orderItem.count({
      where: { productId: id },
    })

    if (orderCount > 0) {
      // Product has orders — cannot hard-delete, deactivate instead
      await prisma.product.update({
        where: { id },
        data: { isActive: false },
      })
      return NextResponse.json({
        data: { deactivated: true },
        message: "Product has existing orders. It has been deactivated instead of deleted.",
        success: true,
      })
    }

    // No orders — safe to hard-delete
    await prisma.product.delete({ where: { id } })
    return apiDeleted()
  } catch (error) {
    return handleApiError(error)
  }
}
