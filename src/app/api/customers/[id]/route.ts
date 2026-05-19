import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

const updateCustomerSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
})

// GET /api/customers/[id] — Get single customer with orders
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        orders: { orderBy: { createdAt: "desc" }, take: 20 },
        invoices: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    })

    if (!customer) throw new ApiError("Customer not found", 404)

    return apiSuccess(customer)
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/customers/[id] — Update customer
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const data = updateCustomerSchema.parse(body)

    const customer = await prisma.customer.update({
      where: { id },
      data,
    })

    return apiSuccess(customer)
  } catch (error) {
    return handleApiError(error)
  }
}
