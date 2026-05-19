/**
 * useApi — Generic fetch hook for calling backend API routes
 *
 * Handles: auth headers, loading state, error state, typed responses.
 * Frontend pages will use this instead of importing mock data directly.
 *
 * Usage:
 *   const { data, isLoading, error, mutate } = useApi<Product[]>("/api/products")
 */

"use client"

import { useState, useEffect, useCallback } from "react"

interface ApiState<T> {
  data: T | null
  isLoading: boolean
  error: string | null
}

interface UseApiReturn<T> extends ApiState<T> {
  mutate: () => Promise<void>
}

export function useApi<T>(url: string | null): UseApiReturn<T> {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    isLoading: !!url,
    error: null,
  })

  const fetchData = useCallback(async () => {
    if (!url) return
    setState((prev) => ({ ...prev, isLoading: true, error: null }))

    try {
      const res = await fetch(url)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Request failed (${res.status})`)
      }
      const json = await res.json()
      setState({ data: json.data ?? json, isLoading: false, error: null })
    } catch (err) {
      setState({ data: null, isLoading: false, error: (err as Error).message })
    }
  }, [url])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  return { ...state, mutate: fetchData }
}

/**
 * apiPost / apiPatch / apiDelete — mutation helpers
 *
 * Usage:
 *   await apiPost("/api/products", { name: "New Product", ... })
 */

export async function apiPost<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return res.json()
}

export async function apiPatch<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return res.json()
}

export async function apiDelete(url: string): Promise<void> {
  const res = await fetch(url, { method: "DELETE" })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error || `Request failed (${res.status})`)
  }
}
