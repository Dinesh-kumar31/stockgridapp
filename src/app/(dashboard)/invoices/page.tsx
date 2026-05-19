"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import Link from "next/link"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { Invoice, InvoiceStatus } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DataGrid } from "@/components/shared/data-table"
import { InvoiceFormDialog } from "@/components/shared/invoice-form-dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  FileText,
  CircleDollarSign,
  Clock,
  CheckCircle2,
  Plus,
  CreditCard,
  Undo2,
  Loader2,
  Printer,
} from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"
import { generateInvoicePDF } from "@/lib/generate-invoice-pdf"

const STATUS_CONFIG: Record<InvoiceStatus, { label: string; className: string }> = {
  UNPAID: { label: "Unpaid", className: "bg-rose-50 text-rose-700" },
  PARTIAL: { label: "Partial", className: "bg-amber-50 text-amber-700" },
  PAID: { label: "Paid", className: "bg-emerald-50 text-emerald-700" },
}

export default function InvoicesPage() {
  const [invoicesList, setInvoicesList] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)

  const fetchInvoices = useCallback(() => {
    fetch("/api/invoices")
      .then((res) => res.json())
      .then((json) => setInvoicesList(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchInvoices() }, [fetchInvoices])

  const totalInvoices = invoicesList.length
  const paidAmount = invoicesList
    .filter((i) => i.status === "PAID")
    .reduce((sum, i) => sum + Number(i.total), 0)
  const unpaidAmount = invoicesList
    .filter((i) => i.status === "UNPAID")
    .reduce((sum, i) => sum + Number(i.total), 0)
  const partialCount = invoicesList.filter((i) => i.status === "PARTIAL").length

  async function handleMarkPaid(invoiceId: string) {
    await fetch(`/api/invoices/${invoiceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID" }),
    })
    fetchInvoices()
  }

  async function handleRevertUnpaid(invoiceId: string) {
    await fetch(`/api/invoices/${invoiceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "UNPAID" }),
    })
    fetchInvoices()
  }

  function handleAddInvoice() {
    fetchInvoices()
  }

  async function handleDownload(invoiceId: string) {
    const res = await fetch(`/api/invoices/${invoiceId}`)
    if (!res.ok) return
    const json = await res.json()
    generateInvoicePDF(json.data)
  }

  const columnDefs = useMemo<ColDef<Invoice>[]>(
    () => [
      {
        headerName: "",
        sortable: false,
        filter: false,
        resizable: false,
        floatingFilter: false,
        width: 50,
        maxWidth: 50,
        cellRenderer: (params: CustomCellRendererProps<Invoice>) => {
          if (!params.data) return null
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 cursor-pointer text-muted-foreground hover:text-primary"
                  onClick={() => handleDownload(params.data!.id)}
                >
                  <Printer className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Print Invoice</TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        field: "invoiceNumber",
        headerName: "Invoice #",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Invoice>) => (
          <span className="font-medium text-primary">
            {params.value}
          </span>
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
        flex: 0.7,
        minWidth: 100,
      },
      {
        headerName: "Order",
        valueGetter: (params) => params.data?.order?.orderNumber ?? "—",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Invoice>) => (
          <Link
            href={`/orders/${params.data?.orderId}`}
            className="text-sm text-primary hover:underline"
          >
            {params.value}
          </Link>
        ),
        flex: 0.7,
        minWidth: 100,
      },
      {
        headerName: "Customer",
        valueGetter: (params) => params.data?.customer?.name ?? "—",
        filter: "agTextColumnFilter",
        flex: 1.3,
        minWidth: 130,
      },
      {
        field: "total",
        headerName: "Amount",
        filter: "agNumberColumnFilter",
        valueFormatter: (params) => `₹${params.value?.toLocaleString() ?? 0}`,
        cellClass: "font-bold",
        flex: 0.8,
        minWidth: 100,
      },
      {
        field: "dueDate",
        headerName: "Due Date",
        filter: "agTextColumnFilter",
        valueFormatter: (params) => params.value ? new Date(params.value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        flex: 0.7,
        minWidth: 100,
      },
      {
        field: "status",
        headerName: "Status",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Invoice>) => {
          const config = STATUS_CONFIG[params.value as InvoiceStatus]
          if (!config) return params.value
          return (
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${config.className}`}>
              {config.label}
            </span>
          )
        },
        flex: 0.7,
        minWidth: 100,
      },
      {
        headerName: "Tax",
        valueGetter: (params) => `${params.data?.taxRate ?? 0}%`,
        flex: 0.4,
        minWidth: 60,
      },
      {
        headerName: "Actions",
        sortable: false,
        filter: false,
        resizable: false,
        floatingFilter: false,
        cellRenderer: (params: CustomCellRendererProps<Invoice>) => {
          if (!params.data) return null
          if (params.data.status === "PAID") {
            return (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 cursor-pointer text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                    onClick={() => handleRevertUnpaid(params.data!.id)}
                  >
                    <Undo2 className="mr-1 size-3" />
                    Revert
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Revert to Unpaid (undo mistake)</TooltipContent>
              </Tooltip>
            )
          }
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 cursor-pointer text-xs"
                  onClick={() => handleMarkPaid(params.data!.id)}
                >
                  <CreditCard className="mr-1 size-3" />
                  Mark Paid
                </Button>
              </TooltipTrigger>
              <TooltipContent>Mark this invoice as fully paid</TooltipContent>
            </Tooltip>
          )
        },
        flex: 0.7,
        minWidth: 110,
      },
    ],
    []
  )

  if (loading) {
    return <PageLoader message="Loading invoices..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
          <p className="text-sm text-muted-foreground">
            Billing and invoice management ({totalInvoices} invoices)
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="mr-2 size-4" />
          Create Invoice
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
              <FileText className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Invoices</p>
              <p className="text-xl font-bold">{totalInvoices}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50">
              <CheckCircle2 className="size-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Paid</p>
              <p className="text-xl font-bold text-emerald-600">₹{paidAmount.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-rose-50">
              <CircleDollarSign className="size-5 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Unpaid</p>
              <p className="text-xl font-bold text-rose-600">₹{unpaidAmount.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-50">
              <Clock className="size-5 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Partial</p>
              <p className="text-xl font-bold text-amber-600">{partialCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <DataGrid
        rowData={invoicesList}
        columnDefs={columnDefs}
        quickFilterPlaceholder="Search invoices..."
        height="calc(100vh - 360px)"
      />

      <InvoiceFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        onSave={handleAddInvoice}
      />
    </div>
  )
}
