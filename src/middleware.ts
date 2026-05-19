import { NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/api/auth"

// Routes that don't require authentication
const PUBLIC_ROUTES = ["/api/auth/login", "/api/auth/logout"]

// Routes that only Admin can access
const ADMIN_ONLY_ROUTES = ["/api/users", "/api/settings"]

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Only protect /api/* routes (frontend pages handle their own auth)
  if (!pathname.startsWith("/api/")) {
    return NextResponse.next()
  }

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next()
  }

  // Check for auth token
  const token = request.cookies.get("stockgrid-token")?.value
  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const payload = await verifyToken(token)
  if (!payload) {
    return NextResponse.json({ error: "Invalid or expired token" }, { status: 401 })
  }

  // Check admin-only routes
  if (ADMIN_ONLY_ROUTES.some((route) => pathname.startsWith(route))) {
    if (payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
  }

  // Attach user info to headers for route handlers
  const response = NextResponse.next()
  response.headers.set("x-user-id", payload.userId)
  response.headers.set("x-user-role", payload.role)

  return response
}

export const config = {
  matcher: ["/api/:path*"],
}
