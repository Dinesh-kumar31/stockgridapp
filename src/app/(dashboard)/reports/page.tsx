"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  TrendingUp,
  Package,
  Users,
  AlertTriangle,
  IndianRupee,
  ShoppingCart,
  BarChart3,
  Loader2,
} from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

interface SalesReport {
  totalRevenue: number
  totalOrders: number
  totalDiscount: number
  totalTax: number
  avgOrderValue: number
  topProducts: { name: string; revenue: number; qty: number }[]
  topCustomers: { name: string; total: number; orders: number }[]
}

interface InventoryReport {
  inventoryValue: number
  lowStockCount: number
  lowStockProducts: { id: string; name: string; stockQty: number }[]
  totalCollected: number
  totalOutstanding: number
}

export default function ReportsPage() {
  const [sales, setSales] = useState<SalesReport | null>(null)
  const [inventory, setInventory] = useState<InventoryReport | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchReports = useCallback(() => {
    Promise.all([
      fetch("/api/reports/sales").then((r) => r.json()),
      fetch("/api/reports/inventory").then((r) => r.json()),
    ])
      .then(([salesJson, invJson]) => {
        setSales(salesJson.data || null)
        setInventory(invJson.data || null)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchReports() }, [fetchReports])

  if (loading) {
    return <PageLoader message="Generating reports..." className="h-64" />
  }

  const totalRevenue = sales?.totalRevenue ?? 0
  const avgOrderValue = sales?.avgOrderValue ?? 0
  const totalDiscount = sales?.totalDiscount ?? 0
  const totalOutstanding = inventory?.totalOutstanding ?? 0
  const inventoryValue = inventory?.inventoryValue ?? 0
  const totalCollected = inventory?.totalCollected ?? 0
  const lowStockCount = inventory?.lowStockCount ?? 0
  const topProducts = sales?.topProducts ?? []
  const topCustomers = sales?.topCustomers ?? []
  const lowStockProducts = inventory?.lowStockProducts ?? []

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-foreground">
          Business overview and key metrics
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50">
              <TrendingUp className="size-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Revenue</p>
              <p className="text-xl font-bold text-emerald-600">₹{totalRevenue.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
              <ShoppingCart className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Avg Order Value</p>
              <p className="text-xl font-bold">₹{avgOrderValue.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-rose-50">
              <IndianRupee className="size-5 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Discount</p>
              <p className="text-xl font-bold text-rose-600">₹{totalDiscount.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50">
              <IndianRupee className="size-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Outstanding</p>
              <p className="text-xl font-bold text-amber-600">₹{totalOutstanding.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-purple-50">
              <Package className="size-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Inventory Value</p>
              <p className="text-xl font-bold">₹{inventoryValue.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="size-4" /> Top Products by Revenue
            </CardTitle>
            <CardDescription>Best-selling items across all orders</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topProducts.map((product, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex size-6 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.qty} units sold</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-emerald-600">₹{(product.revenue ?? 0).toLocaleString()}</span>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-sm text-muted-foreground">No data yet</p>}
            </div>
          </CardContent>
        </Card>

        {/* Top Customers */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4" /> Top Customers
            </CardTitle>
            <CardDescription>Highest-value customers by order total</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topCustomers.map((customer, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex size-6 items-center justify-center rounded-full bg-zinc-100 text-xs font-medium">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{customer.name}</p>
                      <p className="text-xs text-muted-foreground">{customer.orders} orders</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold">₹{(customer.total ?? 0).toLocaleString()}</span>
                </div>
              ))}
              {topCustomers.length === 0 && <p className="text-sm text-muted-foreground">No data yet</p>}
            </div>
          </CardContent>
        </Card>

        {/* Payment Collection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <IndianRupee className="size-4" /> Collection Summary
            </CardTitle>
            <CardDescription>Payment collection vs outstanding</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Collected</span>
                <span className="text-sm font-bold text-emerald-600">₹{totalCollected.toLocaleString()}</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${totalCollected + totalOutstanding > 0 ? Math.min(100, (totalCollected / (totalCollected + totalOutstanding)) * 100) : 0}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>₹{totalCollected.toLocaleString()} collected</span>
                <span>₹{totalOutstanding.toLocaleString()} outstanding</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stock Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="size-4" /> Stock Alerts
            </CardTitle>
            <CardDescription>{lowStockCount} products below threshold</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {lowStockProducts.slice(0, 5).map((product) => (
                <div key={product.id} className="flex items-center justify-between">
                  <span className="text-sm">{product.name}</span>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${product.stockQty <= 3 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>
                    {product.stockQty} left
                  </span>
                </div>
              ))}
              {lowStockProducts.length === 0 && <p className="text-sm text-muted-foreground">All stock levels healthy</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
