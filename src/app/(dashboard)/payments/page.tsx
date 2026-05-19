"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import type { ColDef } from "ag-grid-community"
import type { CustomCellRendererProps } from "ag-grid-react"
import type { Payment, PaymentMethod } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { DataGrid } from "@/components/shared/data-table"
import { PaymentFormDialog } from "@/components/shared/payment-form-dialog"
import {
  Plus,
  CreditCard,
  Banknote,
  Smartphone,
  Building2,
  Loader2,
} from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"

const METHOD_CONFIG: Record<PaymentMethod, { label: string; className: string }> = {
  CASH: { label: "Cash", className: "bg-green-50 text-green-700" },
  UPI: { label: "UPI", className: "bg-purple-50 text-purple-700" },
  CARD: { label: "Card", className: "bg-blue-50 text-blue-700" },
  BANK_TRANSFER: { label: "Bank Transfer", className: "bg-zinc-100 text-zinc-700" },
}

export default function PaymentsPage() {
  const [paymentsList, setPaymentsList] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)

  const fetchPayments = useCallback(() => {
    fetch("/api/payments")
      .then((res) => res.json())
      .then((json) => setPaymentsList(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const totalCollected = paymentsList.reduce((sum, p) => sum + Number(p.amount), 0)
  const cashTotal = paymentsList.filter((p) => p.method === "CASH").reduce((sum, p) => sum + Number(p.amount), 0)
  const upiTotal = paymentsList.filter((p) => p.method === "UPI").reduce((sum, p) => sum + Number(p.amount), 0)
  const bankTotal = paymentsList
    .filter((p) => p.method === "BANK_TRANSFER" || p.method === "CARD")
    .reduce((sum, p) => sum + Number(p.amount), 0)

  const columnDefs = useMemo<ColDef<Payment>[]>(
    () => [
      {
        field: "paidAt",
        headerName: "Date",
        filter: "agTextColumnFilter",
        sort: "desc",
        valueFormatter: (params) => params.value ? new Date(params.value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—",
        flex: 0.8,
        minWidth: 100,
      },
      {
        headerName: "Invoice",
        valueGetter: (params) => params.data?.invoice?.invoiceNumber ?? "—",
        filter: "agTextColumnFilter",
        cellClass: "font-medium",
        flex: 0.8,
        minWidth: 100,
      },
      {
        headerName: "Customer",
        valueGetter: (params) => params.data?.invoice?.customer?.name ?? "—",
        filter: "agTextColumnFilter",
        flex: 1.3,
        minWidth: 130,
      },
      {
        field: "amount",
        headerName: "Amount",
        filter: "agNumberColumnFilter",
        valueFormatter: (params) => `₹${params.value?.toLocaleString() ?? 0}`,
        cellClass: "font-bold text-emerald-600",
        flex: 0.8,
        minWidth: 100,
      },
      {
        field: "method",
        headerName: "Method",
        filter: "agTextColumnFilter",
        cellRenderer: (params: CustomCellRendererProps<Payment>) => {
          const config = METHOD_CONFIG[params.value as PaymentMethod]
          if (!config) return params.value
          return (
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${config.className}`}>
              {config.label}
            </span>
          )
        },
        flex: 0.8,
        minWidth: 110,
      },
      {
        field: "reference",
        headerName: "Reference",
        filter: "agTextColumnFilter",
        cellClass: "font-mono text-xs text-muted-foreground",
        flex: 1.2,
        minWidth: 130,
      },
      {
        headerName: "Recorded By",
        valueGetter: (params) => params.data?.user?.name ?? params.data?.createdBy ?? "\u2014",
        filter: "agTextColumnFilter",
        flex: 0.7,
        minWidth: 90,
      },
    ],
    []
  )

  function handleAddPayment() {
    fetchPayments()
  }

  if (loading) {
    return <PageLoader message="Loading payments..." className="h-64" />
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payments</h1>
          <p className="text-sm text-muted-foreground">
            Track and record payments ({paymentsList.length} records)
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="mr-2 size-4" />
          Record Payment
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50">
              <CreditCard className="size-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Collected</p>
              <p className="text-xl font-bold text-emerald-600">₹{totalCollected.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-green-50">
              <Banknote className="size-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Cash</p>
              <p className="text-xl font-bold">₹{cashTotal.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-purple-50">
              <Smartphone className="size-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">UPI</p>
              <p className="text-xl font-bold">₹{upiTotal.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
              <Building2 className="size-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Card / Bank</p>
              <p className="text-xl font-bold">₹{bankTotal.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <DataGrid
        rowData={paymentsList}
        columnDefs={columnDefs}
        quickFilterPlaceholder="Search by invoice, customer, reference..."
        height="calc(100vh - 360px)"
      />

      <PaymentFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleAddPayment}
      />
    </div>
  )
}
