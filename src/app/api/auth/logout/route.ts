import { clearAuthCookie } from "@/lib/api/auth"
import { apiSuccess } from "@/lib/api/response"

export async function POST() {
  const response = apiSuccess({ message: "Logged out" })
  clearAuthCookie(response)
  return response
}
