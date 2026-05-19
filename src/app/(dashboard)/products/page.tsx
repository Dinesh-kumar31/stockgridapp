"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import Link from "next/link"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { Product } from "@/lib/types"
import type { ProductFormData } from "@/lib/validations/product"
import { Button } from "@/components/ui/button"
import { DataGrid } from "@/components/shared/data-table"
import { ProductFormDialog } from "@/components/shared/product-form-dialog"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

export default function ProductsPage() {
  const [productsList, setProductsList] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null)

  const fetchProducts = useCallback(() => {
    fetch("/api/products")
      .then((res) => res.json())
      .then((json) => setProductsList(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  async function handleSave(data: ProductFormData) {
    if (editingProduct) {
      await fetch(`/api/products/${editingProduct.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    } else {
      await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    }
    setEditingProduct(null)
    fetchProducts()
  }

  async function handleDelete() {
    if (!deletingProduct) return
    await fetch(`/api/products/${deletingProduct.id}`, { method: "DELETE" })
    setDeletingProduct(null)
    fetchProducts()
  }

  // AG Grid column definitions — each column gets its own filter automatically
  const columnDefs = useMemo<ColDef<Product>[]>(
    () => [
      {
        field: "name",
        headerName: "Product",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Product>) => (
          <Link
            href={`/products/${params.data?.id}`}
            className="font-medium text-primary hover:underline"
          >
            {params.value}
          </Link>
        ),
        flex: 2,
        minWidth: 180,
      },
      {
        field: "sku",
        headerName: "SKU",
        filter: "agTextColumnFilter",
        cellClass: "font-mono text-xs text-muted-foreground",
        flex: 1,
        minWidth: 120,
      },
      {
        headerName: "Category",
        valueGetter: (params) => params.data?.category?.name ?? "—",
        filter: "agTextColumnFilter",
        flex: 1.2,
        minWidth: 130,
      },
      {
        field: "price",
        headerName: "Price (₹)",
        filter: "agNumberColumnFilter",
        valueFormatter: (params) => `₹${params.value?.toLocaleString() ?? 0}`,
        cellClass: "font-medium",
        flex: 1,
        minWidth: 110,
      },
      {
        field: "stockQty",
        headerName: "Stock",
        filter: "agNumberColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Product>) => {
          if (!params.data) return null
          const isLow = params.data.stockQty <= params.data.lowStockThreshold
          return (
            <span className={isLow ? "font-bold text-rose-600" : "font-bold text-emerald-600"}>
              {params.data.stockQty}
              {isLow && (
                <span className="ml-1.5 text-xs font-semibold text-rose-500">Low</span>
              )}
            </span>
          )
        },
        flex: 0.8,
        minWidth: 90,
      },
      {
        field: "isActive",
        headerName: "Status",
        valueGetter: (params) => (params.data?.isActive ? "Active" : "Inactive"),
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Product>) => {
          const isActive = params.value === "Active"
          return (
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-zinc-100 text-zinc-500"
              }`}
            >
              {params.value}
            </span>
          )
        },
        flex: 0.8,
        minWidth: 100,
      },
      {
        headerName: "Actions",
        sortable: false,
        filter: false,
        resizable: false,
        floatingFilter: false,
        cellRenderer: (params: CustomCellRendererProps<Product>) => {
          if (!params.data) return null
          return (
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 cursor-pointer"
                    onClick={() => { setEditingProduct(params.data!); setFormOpen(true) }}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Edit product</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 cursor-pointer text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                    onClick={() => { setDeletingProduct(params.data!); setDeleteOpen(true) }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete product</TooltipContent>
              </Tooltip>
            </div>
          )
        },
        width: 90,
        maxWidth: 90,
      },
    ],
    []
  )

  if (loading) {
    return <PageLoader message="Loading products..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products</h1>
          <p className="text-sm text-muted-foreground">
            Manage your product catalog ({productsList.length} products)
          </p>
        </div>
        <Button onClick={() => { setEditingProduct(null); setFormOpen(true) }}>
          <Plus className="mr-2 size-4" />
          Add Product
        </Button>
      </div>

      <DataGrid
        rowData={productsList}
        columnDefs={columnDefs}
        quickFilterPlaceholder="Search products by name, SKU, category..."
        height="calc(100vh - 260px)"
      />

      <ProductFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        product={editingProduct}
        onSave={handleSave}
      />

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Product"
        description={`Are you sure you want to delete "${deletingProduct?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
      />
    </div>
  )
}