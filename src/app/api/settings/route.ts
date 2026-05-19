import { NextRequest } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

// Accept string, number, or boolean values — all stored as strings
const updateSettingSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.boolean()]).transform(String)
)

// GET /api/settings — Get all settings as key-value object
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const settings = await prisma.setting.findMany()
    // Parse stored strings back to proper types
    const result = Object.fromEntries(
      settings.map((s) => [s.key, parseSettingValue(s.value)])
    )

    return apiSuccess(result)
  } catch (error) {
    return handleApiError(error)
  }
}

// PATCH /api/settings — Update settings (Admin only)
export async function PATCH(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload || payload.role !== "ADMIN") {
      throw new ApiError("Forbidden", 403)
    }

    const body = await request.json()
    const data = updateSettingSchema.parse(body)

    // Upsert each key-value pair (all values are stringified by Zod transform)
    await prisma.$transaction(
      Object.entries(data).map(([key, value]) =>
        prisma.setting.upsert({
          where: { key },
          create: { key, value },
          update: { value },
        })
      )
    )

    // Return updated settings with proper types
    const settings = await prisma.setting.findMany()
    const result = Object.fromEntries(
      settings.map((s) => [s.key, parseSettingValue(s.value)])
    )

    return apiSuccess(result)
  } catch (error) {
    return handleApiError(error)
  }
}

/** Parse string values back to number/boolean where appropriate */
function parseSettingValue(value: string): string | number | boolean {
  if (value === "true") return true
  if (value === "false") return false
  const num = Number(value)
  if (!isNaN(num) && value.trim() !== "") return num
  return value
}
