"use client"

import { useState, useEffect } from "react"
import type { Payment, PaymentMethod } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { CreditCard, Banknote, Smartphone, Building2, Loader2 } from "lucide-react"

const METHOD_ICON: Record<PaymentMethod, typeof CreditCard> = {
  CASH: Banknote,
  UPI: Smartphone,
  CARD: CreditCard,
  BANK_TRANSFER: Building2,
}

const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  BANK_TRANSFER: "Bank Transfer",
}

export default function PortalPaymentsPage() {
  const [myPayments, setMyPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/payments")
      .then((r) => r.json())
      .then((json) => setMyPayments(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
  }

  const totalPaid = myPayments.reduce((sum, p) => sum + Number(p.amount), 0)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Payments</h1>
          <p className="text-sm text-muted-foreground">
            {myPayments.length} payment{myPayments.length !== 1 ? "s" : ""} recorded
          </p>
        </div>
        <div className="rounded-lg bg-emerald-50 px-3 py-2 text-right">
          <p className="text-xs text-emerald-600">Total Paid</p>
          <p className="text-lg font-bold text-emerald-700">₹{totalPaid.toLocaleString()}</p>
        </div>
      </div>

      {myPayments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <CreditCard className="size-10 text-zinc-300" />
            <p className="mt-2 text-sm text-muted-foreground">No payments recorded yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {myPayments.map((payment) => {
            const MethodIcon = METHOD_ICON[payment.method]
            return (
              <Card key={payment.id} className="transition-shadow hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-zinc-100">
                        <MethodIcon className="size-4 text-zinc-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{METHOD_LABEL[payment.method]}</p>
                        <p className="text-xs text-muted-foreground">
                          {payment.paidAt} · Invoice {payment.invoice?.invoiceNumber ?? "—"}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600">₹{Number(payment.amount).toLocaleString()}</p>
                      <p className="font-mono text-xs text-muted-foreground">{payment.reference}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
