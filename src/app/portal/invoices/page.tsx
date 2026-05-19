"use client"

import { useState, useEffect } from "react"
import type { Invoice, InvoiceStatus } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, Loader2 } from "lucide-react"

const STATUS_STYLE: Record<InvoiceStatus, string> = {
  UNPAID: "bg-red-50 text-red-700",
  PARTIAL: "bg-amber-50 text-amber-700",
  PAID: "bg-emerald-50 text-emerald-700",
}

export default function PortalInvoicesPage() {
  const [myInvoices, setMyInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/invoices")
      .then((r) => r.json())
      .then((json) => setMyInvoices(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
  }

  const totalOwed = myInvoices
    .filter((i) => i.status !== "PAID")
    .reduce((sum, i) => sum + Number(i.total), 0)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Invoices</h1>
          <p className="text-sm text-muted-foreground">
            {myInvoices.length} invoices
          </p>
        </div>
        {totalOwed > 0 && (
          <div className="rounded-lg bg-amber-50 px-3 py-2 text-right">
            <p className="text-xs text-amber-600">Amount Due</p>
            <p className="text-lg font-bold text-amber-700">₹{totalOwed.toLocaleString()}</p>
          </div>
        )}
      </div>

      {myInvoices.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FileText className="size-10 text-zinc-300" />
            <p className="mt-2 text-sm text-muted-foreground">No invoices yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {myInvoices.map((invoice) => (
            <Card key={invoice.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <FileText className="size-4 text-zinc-400" />
                      <span className="font-mono text-sm font-bold">{invoice.invoiceNumber}</span>
                      <Badge variant="secondary" className={STATUS_STYLE[invoice.status]}>
                        {invoice.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Issued {invoice.createdAt} · Due {invoice.dueDate}
                    </p>
                  </div>
                  <span className="text-lg font-bold">₹{Number(invoice.total).toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
