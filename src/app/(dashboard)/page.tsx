"use client"

import { useEffect, useState } from "react"
import {
  IndianRupee,
  ShoppingCart,
  PackageX,
  AlertTriangle,
  TrendingUp,
  Clock,
  ArrowUpRight,
  Loader2,
} from "lucide-react"

interface DashboardData {
  stats: {
    totalRevenue: number
    ordersToday: number
    lowStockCount: number
    outstanding: number
    customersWithBalance: number
  }
  recentOrders: { id: string; orderNumber: string; customer: string; total: number; status: string }[]
  lowStockItems: { name: string; stock: number; threshold: number }[]
}

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-zinc-100 text-zinc-600",
  CONFIRMED: "bg-blue-100 text-blue-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-rose-100 text-rose-600",
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((json) => setData(json.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!data) return <p className="text-muted-foreground p-6">Failed to load dashboard.</p>

  const stats = [
    {
      label: "Total Revenue",
      value: `₹${data.stats.totalRevenue.toLocaleString("en-IN")}`,
      sub: "All delivered orders",
      icon: IndianRupee,
      color: "bg-emerald-50 text-emerald-600 border-emerald-200",
      iconBg: "bg-emerald-100",
      trend: "up" as const,
    },
    {
      label: "Orders Today",
      value: String(data.stats.ordersToday),
      sub: "Created today",
      icon: ShoppingCart,
      color: "bg-blue-50 text-blue-600 border-blue-200",
      iconBg: "bg-blue-100",
      trend: "up" as const,
    },
    {
      label: "Low Stock Items",
      value: String(data.stats.lowStockCount),
      sub: "Needs attention",
      icon: PackageX,
      color: "bg-amber-50 text-amber-600 border-amber-200",
      iconBg: "bg-amber-100",
      trend: "warn" as const,
    },
    {
      label: "Outstanding",
      value: `₹${data.stats.outstanding.toLocaleString("en-IN")}`,
      sub: `${data.stats.customersWithBalance} customers`,
      icon: AlertTriangle,
      color: "bg-rose-50 text-rose-600 border-rose-200",
      iconBg: "bg-rose-100",
      trend: "warn" as const,
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of your business today</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`relative overflow-hidden rounded-xl border p-5 shadow-sm transition-shadow hover:shadow-md ${stat.color}`}
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider opacity-70">{stat.label}</p>
                <p className="text-3xl font-extrabold tracking-tight">{stat.value}</p>
              </div>
              <div className={`rounded-lg p-2.5 ${stat.iconBg}`}>
                <stat.icon className="size-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1 text-xs font-medium opacity-80">
              {stat.trend === "up" ? <TrendingUp className="size-3.5" /> : <Clock className="size-3.5" />}
              {stat.sub}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-7">
        <div className="rounded-xl border bg-card shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h3 className="font-semibold">Recent Orders</h3>
            <a href="/orders" className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              View all <ArrowUpRight className="size-3" />
            </a>
          </div>
          <div className="divide-y">
            {data.recentOrders.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted-foreground">No orders yet</p>
            ) : (
              data.recentOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">{order.customer}</p>
                    <p className="text-xs text-muted-foreground">{order.orderNumber}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-sm font-semibold">₹{order.total.toLocaleString("en-IN")}</p>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOR[order.status] || ""}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-card shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h3 className="font-semibold">Low Stock Alerts</h3>
            <a href="/inventory" className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              View all <ArrowUpRight className="size-3" />
            </a>
          </div>
          <div className="divide-y">
            {data.lowStockItems.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted-foreground">All stock levels OK</p>
            ) : (
              data.lowStockItems.map((item) => {
                const pct = Math.round((item.stock / item.threshold) * 100)
                return (
                  <div key={item.name} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-sm font-semibold text-rose-600">{item.stock} left</p>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-rose-100">
                      <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${Math.min(pct, 100)}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Threshold: {item.threshold} units</p>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
