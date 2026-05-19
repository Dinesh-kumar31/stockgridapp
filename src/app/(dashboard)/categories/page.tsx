"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import Link from "next/link"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { Category } from "@/lib/types"
import type { CategoryFormData } from "@/lib/validations/category"
import { Button } from "@/components/ui/button"
import { DataGrid } from "@/components/shared/data-table"
import { CategoryFormDialog } from "@/components/shared/category-form-dialog"
import { CategoryDeleteDialog } from "@/components/shared/category-delete-dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Plus, Pencil, Trash2, AlertTriangle, Loader2 } from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

interface CategoryRow extends Category {
  productCount: number
}

export default function CategoriesPage() {
  const [categoriesList, setCategoriesList] = useState<CategoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null)

  const fetchCategories = useCallback(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((json) => setCategoriesList(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchCategories() }, [fetchCategories])

  function getProductNames(categoryId: string): string[] {
    return [] // Server handles validation on delete
  }

  const rowData = categoriesList

  async function handleSave(data: CategoryFormData) {
    if (editingCategory) {
      await fetch(`/api/categories/${editingCategory.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    } else {
      await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    }
    setEditingCategory(null)
    fetchCategories()
  }

  async function handleDelete() {
    if (!deletingCategory) return
    const res = await fetch(`/api/categories/${deletingCategory.id}`, { method: "DELETE" })
    if (!res.ok) {
      const data = await res.json()
      alert(data.error || "Cannot delete")
    }
    setDeletingCategory(null)
    fetchCategories()
  }

  function openCreate() { setEditingCategory(null); setFormOpen(true) }
  function openEdit(category: Category) { setEditingCategory(category); setFormOpen(true) }
  function openDelete(category: Category) { setDeletingCategory(category); setDeleteOpen(true) }

  // AG Grid column definitions
  const columnDefs = useMemo<ColDef<CategoryRow>[]>(
    () => [
      {
        field: "name",
        headerName: "Category",
        filter: "agTextColumnFilter",
        cellClass: "font-medium",
        flex: 1.5,
        minWidth: 150,
      },
      {
        field: "description",
        headerName: "Description",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<CategoryRow>) =>
          params.value || <span className="text-muted-foreground">—</span>,
        flex: 2.5,
        minWidth: 200,
      },
      {
        field: "productCount",
        headerName: "Products",
        filter: "agNumberColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<CategoryRow>) => (
          <span className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
            {params.value} {params.value === 1 ? "product" : "products"}
          </span>
        ),
        flex: 0.8,
        minWidth: 110,
      },
      {
        headerName: "Actions",
        sortable: false,
        filter: false,
        resizable: false,
        floatingFilter: false,
        cellRenderer: (params: CustomCellRendererProps<CategoryRow>) => {
          if (!params.data) return null
          return (
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 cursor-pointer"
                    onClick={() => openEdit(params.data!)}
                  >
                    <Pencil className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Edit category</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 cursor-pointer text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                    onClick={() => openDelete(params.data!)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Delete category</TooltipContent>
              </Tooltip>
            </div>
          )
        },
        flex: 0.5,
        minWidth: 90,
      },
    ],
    []
  )

  if (loading) {
    return <PageLoader message="Loading categories..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Categories</h1>
          <p className="text-sm text-muted-foreground">
            Organize products into categories ({categoriesList.length} total)
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          Add Category
        </Button>
      </div>

      {/* AG Grid */}
      <DataGrid
        rowData={rowData}
        columnDefs={columnDefs}
        quickFilterPlaceholder="Search categories..."
        height="calc(100vh - 320px)"
        pagination={false}
      />

      {/* Hint about delete */}
      {categoriesList.some((c) => (c.productCount ?? 0) > 0) && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <p className="text-xs text-amber-800">
            <span className="font-semibold">Tip:</span> To delete a category that has products,
            first edit those products and move them to another category from the{" "}
            <Link href="/products" className="font-medium underline">Products</Link> page.
          </p>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <CategoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        category={editingCategory}
        onSave={handleSave}
      />

      {/* Delete Dialog */}
      {deletingCategory && (
        <CategoryDeleteDialog
          open={deleteOpen}
          onOpenChange={(open) => {
            setDeleteOpen(open)
            if (!open) setDeletingCategory(null)
          }}
          categoryName={deletingCategory.name}
          productNames={getProductNames(deletingCategory.id)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  )
}
