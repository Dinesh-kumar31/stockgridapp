/**
 * JWT Auth Helpers
 *
 * Handles token creation, verification, and cookie management.
 * Used by: API route handlers, middleware
 */

import { SignJWT, jwtVerify, type JWTPayload } from "jose"
import { NextRequest } from "next/server"

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-secret-change-in-production"
)

const TOKEN_EXPIRY = "24h"
const COOKIE_NAME = "stockgrid-token"

export interface TokenPayload extends JWTPayload {
  userId: string
  email: string
  role: "ADMIN" | "STAFF"
}

/** Create a signed JWT token */
export async function createToken(payload: Omit<TokenPayload, "iat" | "exp">): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(JWT_SECRET)
}

/** Verify and decode a JWT token */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload as TokenPayload
  } catch {
    return null
  }
}

/** Get the current user from the request cookie */
export async function getCurrentUser(request: NextRequest): Promise<TokenPayload | null> {
  const token = request.cookies.get(COOKIE_NAME)?.value
  if (!token) return null
  return verifyToken(token)
}

/** Set the auth cookie on a Response after login */
export function setAuthCookie(response: Response, token: string): void {
  const cookie = [
    `${COOKIE_NAME}=${token}`,
    "HttpOnly",
    `Max-Age=${60 * 60 * 24}`,
    "Path=/",
    "SameSite=Lax",
    ...(process.env.NODE_ENV === "production" ? ["Secure"] : []),
  ].join("; ")
  response.headers.append("Set-Cookie", cookie)
}

/** Clear the auth cookie on a Response for logout */
export function clearAuthCookie(response: Response): void {
  const cookie = [
    `${COOKIE_NAME}=`,
    "HttpOnly",
    "Max-Age=0",
    "Path=/",
  ].join("; ")
  response.headers.append("Set-Cookie", cookie)
}
