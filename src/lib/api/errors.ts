/**
 * API Error Handling
 *
 * Standardized error responses for all API routes.
 * Usage: throw new ApiError(404, "Product not found")
 */

import { NextResponse } from "next/server"

export class ApiError extends Error {
  public statusCode: number

  constructor(message: string, statusCode: number = 400) {
    super(message)
    this.name = "ApiError"
    this.statusCode = statusCode
  }
}

/** Standard error response shape */
interface ErrorResponse {
  error: string
  statusCode: number
  details?: unknown
}

/** Convert any error to a NextResponse */
export function handleApiError(error: unknown): NextResponse<ErrorResponse> {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message, statusCode: error.statusCode },
      { status: error.statusCode }
    )
  }

  // Zod validation errors
  if (error instanceof Error && error.name === "ZodError") {
    return NextResponse.json(
      { error: "Validation failed", statusCode: 400, details: JSON.parse(error.message) },
      { status: 400 }
    )
  }

  // Prisma known errors (unique constraint, not found, etc.)
  if (error instanceof Error && error.message.includes("Unique constraint")) {
    return NextResponse.json(
      { error: "A record with this value already exists", statusCode: 409 },
      { status: 409 }
    )
  }

  // Unknown errors — log and return 500
  console.error("[API Error]", error)
  return NextResponse.json(
    { error: "Internal server error", statusCode: 500 },
    { status: 500 }
  )
}
