"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ShoppingCart, FileText, CreditCard, LogOut } from "lucide-react"

const NAV_ITEMS = [
  { href: "/portal/orders", label: "Orders", icon: ShoppingCart },
  { href: "/portal/invoices", label: "Invoices", icon: FileText },
  { href: "/portal/payments", label: "Payments", icon: CreditCard },
]

export default function PortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b bg-white dark:bg-zinc-900">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-6">
            <p className="text-sm font-bold tracking-tight">StockGrid Portal</p>
            <nav className="hidden items-center gap-1 sm:flex">
              {NAV_ITEMS.map((item) => {
                const isActive = pathname.startsWith(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
                      isActive
                        ? "bg-zinc-100 font-medium text-zinc-900"
                        : "text-zinc-500 hover:text-zinc-700"
                    }`}
                  >
                    <item.icon className="size-3.5" />
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </div>
          <Link href="/login" className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-700">
            <LogOut className="size-3.5" /> Sign Out
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">{children}</main>
    </div>
  )
}
