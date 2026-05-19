import { NextRequest } from "next/server"
import { hash } from "bcryptjs"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess, apiCreated } from "@/lib/api/response"

const createUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["ADMIN", "STAFF"]),
})

// GET /api/users — List all users (Admin only)
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload || payload.role !== "ADMIN") {
      throw new ApiError("Forbidden", 403)
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    })

    return apiSuccess(users)
  } catch (error) {
    return handleApiError(error)
  }
}

// POST /api/users — Create new user (Admin only)
export async function POST(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload || payload.role !== "ADMIN") {
      throw new ApiError("Forbidden", 403)
    }

    const body = await request.json()
    const { name, email, password, role } = createUserSchema.parse(body)

    const passwordHash = await hash(password, 12)

    const user = await prisma.user.create({
      data: { name, email, passwordHash, role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    })

    return apiCreated(user)
  } catch (error) {
    return handleApiError(error)
  }
}
