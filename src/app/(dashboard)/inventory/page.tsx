"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { Product, StockMovement } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"
import { DataGrid } from "@/components/shared/data-table"
import { StockMovementDialog } from "@/components/shared/stock-movement-dialog"
import {
  Plus,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  AlertTriangle,
  TrendingDown,
  Loader2,
} from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

export default function InventoryPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [productsList, setProductsList] = useState<Product[]>([])
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(() => {
    Promise.all([
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/inventory/movements").then((r) => r.json()),
    ])
      .then(([prodJson, movJson]) => {
        setProductsList(prodJson.data || [])
        setMovements(movJson.data || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const totalProducts = productsList.length
  const lowStockCount = productsList.filter(
    (p) => p.stockQty <= p.lowStockThreshold && p.isActive
  ).length
  const totalStockValue = productsList.reduce(
    (sum, p) => sum + p.stockQty * Number(p.costPrice),
    0
  )
  const totalIn = movements
    .filter((m) => m.type === "IN")
    .reduce((sum, m) => sum + Math.abs(m.quantity), 0)
  const totalOut = movements
    .filter((m) => m.type === "OUT")
    .reduce((sum, m) => sum + Math.abs(m.quantity), 0)

  // AG Grid columns for Stock Levels tab
  const stockColumns = useMemo<ColDef<Product>[]>(
    () => [
      {
        field: "name",
        headerName: "Product",
        filter: "agTextColumnFilter",
        flex: 2,
        minWidth: 180,
      },
      {
        field: "sku",
        headerName: "SKU",
        filter: "agTextColumnFilter",
        cellClass: "font-mono text-xs",
        flex: 1,
        minWidth: 100,
      },
      {
        headerName: "Category",
        valueGetter: (params) => params.data?.category?.name ?? "—",
        filter: "agTextColumnFilter",
        flex: 1.2,
        minWidth: 130,
      },
      {
        field: "stockQty",
        headerName: "Current Stock",
        filter: "agNumberColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Product>) => {
          if (!params.data) return null
          const isLow = params.data.stockQty <= params.data.lowStockThreshold
          return (
            <span className={isLow ? "font-bold text-rose-600" : "font-medium"}>
              {params.data.stockQty}
            </span>
          )
        },
        flex: 0.8,
      },
      {
        field: "lowStockThreshold",
        headerName: "Threshold",
        filter: "agNumberColumnFilter",
        cellClass: "text-muted-foreground",
        flex: 0.7,
      },
      {
        headerName: "Status",
        valueGetter: (params) => {
          if (!params.data) return ""
          if (!params.data.isActive) return "Inactive"
          if (params.data.stockQty === 0) return "Out of Stock"
          if (params.data.stockQty <= params.data.lowStockThreshold) return "Low Stock"
          return "In Stock"
        },
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Product>) => {
          const colors: Record<string, string> = {
            "In Stock": "bg-emerald-50 text-emerald-700",
            "Low Stock": "bg-amber-50 text-amber-700",
            "Out of Stock": "bg-rose-50 text-rose-700",
            Inactive: "bg-zinc-100 text-zinc-500",
          }
          const cls = colors[params.value] ?? "bg-zinc-100 text-zinc-500"
          return (
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${cls}`}>
              {params.value}
            </span>
          )
        },
        flex: 1,
        minWidth: 110,
      },
      {
        headerName: "Stock Value",
        valueGetter: (params) =>
          params.data ? params.data.stockQty * params.data.costPrice : 0,
        valueFormatter: (params) => `₹${params.value?.toLocaleString() ?? 0}`,
        filter: "agNumberColumnFilter",
        cellClass: "font-medium",
        flex: 1,
        minWidth: 110,
      },
    ],
    []
  )

  // AG Grid columns for Movement Log tab
  const movementColumns = useMemo<ColDef<StockMovement>[]>(
    () => [
      {
        field: "createdAt",
        headerName: "Date",
        filter: "agTextColumnFilter",
        sort: "desc",
        valueFormatter: (params) => params.value ? new Date(params.value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        flex: 0.8,
        minWidth: 110,
      },
      {
        headerName: "Product",
        valueGetter: (params) => params.data?.product?.name ?? "—",
        filter: "agTextColumnFilter",
        flex: 2,
        minWidth: 160,
      },
      {
        field: "type",
        headerName: "Type",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<StockMovement>) => {
          const colors: Record<string, string> = {
            IN: "bg-emerald-50 text-emerald-700",
            OUT: "bg-rose-50 text-rose-700",
            ADJUSTMENT: "bg-amber-50 text-amber-700",
          }
          const labels: Record<string, string> = {
            IN: "Stock In",
            OUT: "Stock Out",
            ADJUSTMENT: "Adjustment",
          }
          const cls = colors[params.value] ?? ""
          return (
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${cls}`}>
              {labels[params.value] ?? params.value}
            </span>
          )
        },
        flex: 0.8,
        minWidth: 100,
      },
      {
        field: "quantity",
        headerName: "Qty",
        filter: "agNumberColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<StockMovement>) => {
          if (!params.data) return null
          const prefix = params.data.type === "IN" ? "+" : params.data.type === "OUT" ? "−" : ""
          const cls = params.data.type === "IN" ? "text-emerald-600" : params.data.type === "OUT" ? "text-rose-600" : "text-amber-600"
          return (
            <span className={`font-semibold ${cls}`}>
              {prefix}{Math.abs(params.data.quantity)}
            </span>
          )
        },
        flex: 0.5,
        minWidth: 70,
      },
      {
        field: "reason",
        headerName: "Reason",
        filter: "agTextColumnFilter",
        flex: 2.5,
        minWidth: 200,
      },
      {
        headerName: "By",
        valueGetter: (params) => params.data?.user?.name ?? params.data?.createdBy ?? "—",
        filter: "agTextColumnFilter",
        flex: 0.7,
        minWidth: 80,
      },
    ],
    []
  )

  function handleAddMovement() {
    fetchData()
  }

  if (loading) {
    return <PageLoader message="Loading inventory..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
          <p className="text-sm text-muted-foreground">
            Stock levels, movements, and alerts
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 size-4" />
          Record Movement
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
              <Package className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Products</p>
              <p className="text-xl font-bold">{totalProducts}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50">
              <AlertTriangle className="size-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Low Stock Items</p>
              <p className="text-xl font-bold text-amber-600">{lowStockCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50">
              <ArrowDownToLine className="size-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Stock In</p>
              <p className="text-xl font-bold text-emerald-600">+{totalIn}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-rose-50">
              <TrendingDown className="size-5 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Stock Out</p>
              <p className="text-xl font-bold text-rose-600">−{totalOut}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs: Stock Levels vs Movement Log */}
      <Tabs defaultValue="levels" className="space-y-4">
        <TabsList>
          <TabsTrigger value="levels">Stock Levels</TabsTrigger>
          <TabsTrigger value="movements">Movement Log</TabsTrigger>
        </TabsList>

        <TabsContent value="levels">
          <DataGrid
            rowData={productsList.filter((p) => p.isActive)}
            columnDefs={stockColumns}
            quickFilterPlaceholder="Search products..."
            height="calc(100vh - 420px)"
          />
        </TabsContent>

        <TabsContent value="movements">
          <DataGrid
            rowData={movements}
            columnDefs={movementColumns}
            quickFilterPlaceholder="Search movements..."
            height="calc(100vh - 420px)"
            paginationPageSize={10}
          />
        </TabsContent>
      </Tabs>

      {/* Add Stock Movement Dialog */}
      <StockMovementDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleAddMovement}
      />
    </div>
  )
}
