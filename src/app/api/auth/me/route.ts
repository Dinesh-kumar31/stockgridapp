import { NextRequest } from "next/server"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"
import { prisma } from "@/lib/db/prisma"

export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) {
      return Response.json({ error: "Not authenticated" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    })

    if (!user || !user.isActive) {
      return Response.json({ error: "User not found or disabled" }, { status: 401 })
    }

    return apiSuccess({ user })
  } catch (error) {
    return handleApiError(error)
  }
}
