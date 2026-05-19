import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"
import bcrypt from "bcryptjs"

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).optional(),
}).refine(
  (data) => {
    // If changing password, both current and new must be provided
    if (data.newPassword && !data.currentPassword) return false
    if (data.currentPassword && !data.newPassword) return false
    return true
  },
  { message: "Both current and new password are required to change password" }
)

// PATCH /api/auth/profile — Update own profile
export async function PATCH(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const body = await request.json()
    const data = updateProfileSchema.parse(body)

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    })
    if (!user) throw new ApiError("User not found", 404)

    // Handle password change
    if (data.currentPassword && data.newPassword) {
      const valid = await bcrypt.compare(data.currentPassword, user.passwordHash)
      if (!valid) throw new ApiError("Current password is incorrect", 400)

      const passwordHash = await bcrypt.hash(data.newPassword, 12)
      await prisma.user.update({
        where: { id: payload.userId },
        data: { passwordHash },
      })
    }

    // Handle name update
    if (data.name) {
      await prisma.user.update({
        where: { id: payload.userId },
        data: { name: data.name },
      })
    }

    const updated = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, name: true, email: true, role: true },
    })

    return apiSuccess({ user: updated })
  } catch (error) {
    return handleApiError(error)
  }
}
