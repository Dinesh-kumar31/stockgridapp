"use client"

import { useState, useEffect } from "react"
import type { Order, Customer } from "@/lib/types"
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

interface InvoiceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

export function InvoiceFormDialog({ open, onOpenChange, onSave }: InvoiceFormDialogProps) {
  const [orderId, setOrderId] = useState("")
  const [customerId, setCustomerId] = useState("")
  const [taxRate, setTaxRate] = useState(18)
  const [dueDate, setDueDate] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [ordersList, setOrdersList] = useState<Order[]>([])
  const [customersList, setCustomersList] = useState<Customer[]>([])

  useEffect(() => {
    if (open) {
      Promise.all([
        fetch("/api/orders").then((r) => r.json()),
        fetch("/api/customers").then((r) => r.json()),
      ]).then(([ordersJson, customersJson]) => {
        setOrdersList(ordersJson.data || [])
        setCustomersList(customersJson.data || [])
      }).catch(() => {})
    }
  }, [open])

  const selectedOrder = ordersList.find((o) => o.id === orderId)

  function resetForm() {
    setOrderId("")
    setCustomerId("")
    setTaxRate(18)
    setDueDate("")
    setErrors({})
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const newErrors: Record<string, string> = {}

    if (!orderId) newErrors.orderId = "Select an order"
    if (!customerId) newErrors.customerId = "Select a customer"
    if (!dueDate) newErrors.dueDate = "Set a due date"

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setIsLoading(true)
    // Convert date input (YYYY-MM-DD) to ISO 8601 datetime for Zod validation
    const dueDateISO = dueDate ? new Date(dueDate).toISOString() : null
    await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, taxRate, dueDate: dueDateISO }),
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
          <DialogTitle>Create Invoice</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Order</Label>
            <Select value={orderId} onValueChange={(v) => {
              setOrderId(v)
              const order = ordersList.find((o) => o.id === v)
              if (order) setCustomerId(order.customerId)
              setErrors((p) => ({ ...p, orderId: "" }))
            }}>
              <SelectTrigger>
                <SelectValue placeholder="Select order" />
              </SelectTrigger>
              <SelectContent>
                {ordersList
                  .filter((o) => o.status === "CONFIRMED" || o.status === "DELIVERED")
                  .map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.orderNumber} — {o.customer?.name} (₹{Number(o.total).toLocaleString()})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {errors.orderId && <p className="text-xs text-destructive">{errors.orderId}</p>}
          </div>

          <div className="space-y-2">
            <Label>Customer</Label>
            <Select value={customerId} onValueChange={(v) => { setCustomerId(v); setErrors((p) => ({ ...p, customerId: "" })) }}>
              <SelectTrigger>
                <SelectValue placeholder="Select customer" />
              </SelectTrigger>
              <SelectContent>
                {customersList.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.customerId && <p className="text-xs text-destructive">{errors.customerId}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Tax Rate (%)</Label>
              <Input
                type="number"
                min={0}
                max={28}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => { setDueDate(e.target.value); setErrors((p) => ({ ...p, dueDate: "" })) }}
              />
              {errors.dueDate && <p className="text-xs text-destructive">{errors.dueDate}</p>}
            </div>
          </div>

          {selectedOrder && (
            <div className="rounded-lg bg-zinc-50 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{Number(selectedOrder.total).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tax ({taxRate}%)</span>
                <span>₹{(Number(selectedOrder.total) * taxRate / 100).toLocaleString()}</span>
              </div>
              <div className="mt-1 flex justify-between border-t pt-1 font-bold">
                <span>Invoice Total</span>
                <span>₹{(Number(selectedOrder.total) * (1 + taxRate / 100)).toLocaleString()}</span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
              Create Invoice
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
