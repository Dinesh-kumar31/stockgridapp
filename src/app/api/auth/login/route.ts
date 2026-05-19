import { NextRequest } from "next/server"
import { compare } from "bcryptjs"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { createToken, setAuthCookie } from "@/lib/api/auth"
import { handleApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = loginSchema.parse(body)

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user || !user.isActive) {
      return Response.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    const valid = await compare(password, user.passwordHash)
    if (!valid) {
      return Response.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    // Create JWT and set cookie
    const token = await createToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    })

    const response = apiSuccess({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })

    setAuthCookie(response, token)
    return response
  } catch (error) {
    return handleApiError(error)
  }
}
