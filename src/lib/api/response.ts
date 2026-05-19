/**
 * API Response Helpers
 *
 * Typed, consistent response format for all API routes.
 */

import { NextResponse } from "next/server"

/** Standard success response */
export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json({ data, success: true }, { status })
}

/** Paginated list response */
export function apiPaginated<T>(data: {
  items: T[]
  total: number
  page: number
  limit: number
}) {
  return NextResponse.json({
    data: data.items,
    pagination: {
      total: data.total,
      page: data.page,
      limit: data.limit,
      totalPages: Math.ceil(data.total / data.limit),
    },
    success: true,
  })
}

/** Created response (201) */
export function apiCreated<T>(data: T) {
  return apiSuccess(data, 201)
}

/** No content response (204) — for deletes */
export function apiDeleted() {
  return new NextResponse(null, { status: 204 })
}
