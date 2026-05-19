"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import Link from "next/link"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { Order, OrderStatus } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DataGrid } from "@/components/shared/data-table"
import {
  Plus,
  ShoppingCart,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  Loader2,
} from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

const STATUS_CONFIG: Record<OrderStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-zinc-100 text-zinc-600" },
  CONFIRMED: { label: "Confirmed", className: "bg-blue-50 text-blue-700" },
  DELIVERED: { label: "Delivered", className: "bg-emerald-50 text-emerald-700" },
  CANCELLED: { label: "Cancelled", className: "bg-rose-50 text-rose-600" },
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  const fetchOrders = useCallback(() => {
    fetch("/api/orders")
      .then((res) => res.json())
      .then((json) => setOrders(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  const totalOrders = orders.length
  const draftCount = orders.filter((o) => o.status === "DRAFT").length
  const confirmedCount = orders.filter((o) => o.status === "CONFIRMED").length
  const deliveredCount = orders.filter((o) => o.status === "DELIVERED").length
  const totalRevenue = orders
    .filter((o) => o.status === "DELIVERED")
    .reduce((sum, o) => sum + Number(o.total), 0)

  const columnDefs = useMemo<ColDef<Order>[]>(
    () => [
      {
        field: "orderNumber",
        headerName: "Order #",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Order>) => (
          <Link
            href={`/orders/${params.data?.id}`}
            className="font-medium text-primary hover:underline"
          >
            {params.value}
          </Link>
        ),
        flex: 0.8,
        minWidth: 110,
      },
      {
        field: "createdAt",
        headerName: "Date",
        filter: "agTextColumnFilter",
        sort: "desc",
        valueFormatter: (params) => params.value ? new Date(params.value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        flex: 0.8,
        minWidth: 100,
      },
      {
        headerName: "Customer",
        valueGetter: (params) => params.data?.customer?.name ?? "—",
        filter: "agTextColumnFilter",
        flex: 1.5,
        minWidth: 140,
      },
      {
        field: "status",
        headerName: "Status",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Order>) => {
          const config = STATUS_CONFIG[params.value as OrderStatus]
          if (!config) return params.value
          return (
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${config.className}`}
            >
              {config.label}
            </span>
          )
        },
        flex: 0.8,
        minWidth: 110,
      },
      {
        headerName: "Items",
        valueGetter: (params) => params.data?.items?.length ?? 0,
        filter: "agNumberColumnFilter",
        flex: 0.5,
        minWidth: 70,
      },
      {
        field: "subtotal",
        headerName: "Subtotal",
        filter: "agNumberColumnFilter",
        valueFormatter: (params) => `₹${params.value?.toLocaleString() ?? 0}`,
        flex: 0.8,
        minWidth: 100,
      },
      {
        field: "discountAmount",
        headerName: "Discount",
        filter: "agNumberColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Order>) => {
          if (!params.value || params.value === 0) return <span className="text-muted-foreground">—</span>
          return <span className="text-rose-600">−₹{params.value.toLocaleString()}</span>
        },
        flex: 0.7,
        minWidth: 90,
      },
      {
        field: "total",
        headerName: "Total",
        filter: "agNumberColumnFilter",
        valueFormatter: (params) => `₹${params.value?.toLocaleString() ?? 0}`,
        cellClass: "font-bold",
        flex: 0.8,
        minWidth: 100,
      },
      {
        headerName: "Created By",
        valueGetter: (params) => params.data?.user?.name ?? params.data?.createdBy ?? "—",
        filter: "agTextColumnFilter",
        flex: 0.7,
        minWidth: 90,
      },
    ],
    []
  )

  if (loading) {
    return <PageLoader message="Loading orders..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
          <p className="text-sm text-muted-foreground">
            View and manage orders ({totalOrders} total)
          </p>
        </div>
        <Button asChild>
          <Link href="/orders/new">
            <Plus className="mr-2 size-4" />
            New Order
          </Link>
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-zinc-100">
              <Clock className="size-5 text-zinc-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Draft</p>
              <p className="text-xl font-bold">{draftCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
              <CheckCircle2 className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Confirmed</p>
              <p className="text-xl font-bold text-blue-600">{confirmedCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50">
              <Truck className="size-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Delivered</p>
              <p className="text-xl font-bold text-emerald-600">{deliveredCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-green-50">
              <ShoppingCart className="size-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Revenue</p>
              <p className="text-xl font-bold text-green-600">₹{totalRevenue.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AG Grid */}
      <DataGrid
        rowData={orders}
        columnDefs={columnDefs}
        quickFilterPlaceholder="Search orders by number, customer, status..."
        height="calc(100vh - 360px)"
      />
    </div>
  )
}
