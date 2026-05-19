"use client"

import { Sidebar } from "@/components/layout/sidebar"
import { Header } from "@/components/layout/header"
import { MobileNav } from "@/components/layout/mobile-nav"
import { useAuth } from "@/lib/hooks/use-auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { PageLoader } from "@/components/shared/page-loader"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login")
    }
  }, [isLoading, user, router])

  if (isLoading) {
    return <PageLoader message="Preparing your workspace..." />
  }

  if (!user) return null

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar — hidden on mobile, visible on lg+ */}
      <div className="hidden w-64 shrink-0 lg:flex">
        <Sidebar />
      </div>

      {/* Main content area */}
      <div className="flex flex-1 flex-col">
        {/* Header with mobile nav trigger */}
        <header className="flex h-14 items-center gap-2 border-b bg-white px-4 lg:px-6">
          {/* Mobile menu — visible only on small screens */}
          <div className="lg:hidden">
            <MobileNav />
          </div>
          <h2 className="text-sm font-bold text-primary lg:hidden">StockGrid</h2>

          {/* Push user menu to the right */}
          <div className="ml-auto">
            <Header />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 bg-gradient-dashboard p-4 lg:p-6">{children}</main>
      </div>
    </div>
  )
}