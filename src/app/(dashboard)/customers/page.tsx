"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { Customer } from "@/lib/types"
import type { CustomerFormData } from "@/lib/validations/customer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DataGrid } from "@/components/shared/data-table"
import { CustomerFormDialog } from "@/components/shared/customer-form-dialog"
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Plus, Users, IndianRupee, UserPlus, Pencil, Trash2, Loader2 } from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

export default function CustomersPage() {
  const [customersList, setCustomersList] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null)

  const fetchCustomers = useCallback(() => {
    fetch("/api/customers")
      .then((res) => res.json())
      .then((json) => setCustomersList(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchCustomers() }, [fetchCustomers])

  const totalCustomers = customersList.length
  const totalOutstanding = customersList.reduce((sum, c) => sum + Number(c.balance), 0)
  const withBalance = customersList.filter((c) => Number(c.balance) > 0).length

  async function handleSave(data: CustomerFormData) {
    if (editingCustomer) {
      await fetch(`/api/customers/${editingCustomer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    } else {
      await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      })
    }
    setEditingCustomer(null)
    fetchCustomers()
  }

  async function handleDelete() {
    if (!deletingCustomer) return
    setDeletingCustomer(null)
    fetchCustomers()
  }

  function openCreate() { setEditingCustomer(null); setFormOpen(true) }
  function openEdit(customer: Customer) { setEditingCustomer(customer); setFormOpen(true) }
  function openDelete(customer: Customer) { setDeletingCustomer(customer); setDeleteOpen(true) }

  // AG Grid column definitions
  const columnDefs = useMemo<ColDef<Customer>[]>(
    () => [
      {
        field: "name",
        headerName: "Customer",
        filter: "agTextColumnFilter",
        cellClass: "font-medium",
        flex: 1.5,
        minWidth: 150,
      },
      {
        field: "phone",
        headerName: "Phone",
        filter: "agTextColumnFilter",
        cellClass: "font-mono text-sm",
        flex: 1,
        minWidth: 120,
      },
      {
        field: "email",
        headerName: "Email",
        filter: "agTextColumnFilter",
        flex: 1.5,
        minWidth: 160,
      },
      {
        field: "address",
        headerName: "Address",
        filter: "agTextColumnFilter",
        flex: 2,
        minWidth: 180,
      },
      {
        field: "balance",
        headerName: "Outstanding (₹)",
        filter: "agNumberColumnFilter",
        valueFormatter: (params) => `₹${params.value?.toLocaleString() ?? 0}`,
        cellRenderer: (params: CustomCellRendererProps<Customer>) => {
          if (!params.data) return null
          const hasBalance = params.data.balance > 0
          return (
            <span className={hasBalance ? "font-semibold text-amber-600" : "text-muted-foreground"}>
              ₹{params.data.balance.toLocaleString()}
            </span>
          )
        },
        flex: 1,
        minWidth: 130,
      },
      {
        headerName: "Actions",
        sortable: false,
        filter: false,
        resizable: false,
        floatingFilter: false,
        cellRenderer: (params: CustomCellRendererProps<Customer>) => {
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
                <TooltipContent>Edit customer</TooltipContent>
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
                <TooltipContent>Delete customer</TooltipContent>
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
    return <PageLoader message="Loading customers..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers</h1>
          <p className="text-sm text-muted-foreground">
            Manage customer accounts ({totalCustomers} customers)
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 size-4" />
          Add Customer
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
              <Users className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Customers</p>
              <p className="text-xl font-bold">{totalCustomers}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50">
              <IndianRupee className="size-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Outstanding</p>
              <p className="text-xl font-bold text-amber-600">₹{totalOutstanding.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-rose-50">
              <UserPlus className="size-5 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">With Balance Due</p>
              <p className="text-xl font-bold text-rose-600">{withBalance}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AG Grid */}
      <DataGrid
        rowData={customersList}
        columnDefs={columnDefs}
        quickFilterPlaceholder="Search by name, phone, email..."
        height="calc(100vh - 360px)"
      />

      {/* Create/Edit Dialog */}
      <CustomerFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        customer={editingCustomer}
        onSave={handleSave}
      />

      {/* Delete Dialog */}
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open)
          if (!open) setDeletingCustomer(null)
        }}
        title="Delete Customer"
        description={`Are you sure you want to delete "${deletingCustomer?.name}"? This action cannot be undone.`}
        onConfirm={handleDelete}
      />
    </div>
  )
}
