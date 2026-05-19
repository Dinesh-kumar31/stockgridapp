"use client"

import { cn } from "@/lib/utils"

interface PageLoaderProps {
  message?: string
  className?: string
}

export function PageLoader({ message = "Loading...", className }: PageLoaderProps) {
  return (
    <div className={cn("flex h-screen flex-col items-center justify-center gap-4", className)}>
      {/* Animated dots loader */}
      <div className="flex items-center gap-1.5">
        <span className="size-3 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
        <span className="size-3 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
        <span className="size-3 animate-bounce rounded-full bg-primary" />
      </div>
      <p className="text-sm font-medium text-muted-foreground animate-pulse">
        {message}
      </p>
    </div>
  )
}
