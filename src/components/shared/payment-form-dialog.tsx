"use client"

import { useState, useEffect } from "react"
import type { Invoice, PaymentMethod } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2 } from "lucide-react"

interface PaymentFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "UPI", label: "UPI" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
]

export function PaymentFormDialog({ open, onOpenChange, onSave }: PaymentFormDialogProps) {
  const [invoiceId, setInvoiceId] = useState("")
  const [amount, setAmount] = useState(0)
  const [method, setMethod] = useState<PaymentMethod>("CASH")
  const [reference, setReference] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [invoicesList, setInvoicesList] = useState<Invoice[]>([])

  useEffect(() => {
    if (open) {
      fetch("/api/invoices")
        .then((r) => r.json())
        .then((json) => setInvoicesList(json.data || []))
        .catch(() => {})
    }
  }, [open])

  const unpaidInvoices = invoicesList.filter((i) => i.status !== "PAID")
  const selectedInvoice = invoicesList.find((i) => i.id === invoiceId)

  function resetForm() {
    setInvoiceId("")
    setAmount(0)
    setMethod("CASH")
    setReference("")
    setErrors({})
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const newErrors: Record<string, string> = {}

    if (!invoiceId) newErrors.invoiceId = "Select an invoice"
    if (amount <= 0) newErrors.amount = "Amount must be greater than 0"
    if (!reference.trim()) newErrors.reference = "Enter a reference number"

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsLoading(true)
    await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invoiceId, amount, method, reference }),
    })

    setIsLoading(false)
    onSave()
    resetForm()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) resetForm() }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Invoice</Label>
            <Select value={invoiceId} onValueChange={(v) => { setInvoiceId(v); setErrors((p) => ({ ...p, invoiceId: "" })) }}>
              <SelectTrigger>
                <SelectValue placeholder="Select invoice" />
              </SelectTrigger>
              <SelectContent>
                {unpaidInvoices.map((inv) => (
                  <SelectItem key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.customer?.name} (₹{Number(inv.total).toLocaleString()})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.invoiceId && <p className="text-xs text-destructive">{errors.invoiceId}</p>}
            {selectedInvoice && (
              <p className="text-xs text-muted-foreground">
                Invoice total: ₹{Number(selectedInvoice.total).toLocaleString()} · Status: {selectedInvoice.status}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Amount (₹)</Label>
              <Input
                type="number"
                min={0.01}
                step="0.01"
                value={amount || ""}
                onChange={(e) => { setAmount(Number(e.target.value)); setErrors((p) => ({ ...p, amount: "" })) }}
              />
              {errors.amount && <p className="text-xs text-destructive">{errors.amount}</p>}
            </div>
            <div className="space-y-2">
              <Label>Method</Label>
              <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Reference / Transaction ID</Label>
            <Input
              placeholder="e.g. UPI-TXN-1234 or Receipt #"
              value={reference}
              onChange={(e) => { setReference(e.target.value); setErrors((p) => ({ ...p, reference: "" })) }}
            />
            {errors.reference && <p className="text-xs text-destructive">{errors.reference}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
              Record Payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
