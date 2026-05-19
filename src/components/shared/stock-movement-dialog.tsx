"use client"

import { useState, useEffect } from "react"
import type { Product, StockMovementType } from "@/lib/types"
import {
  stockMovementSchema,
  type StockMovementFormData,
} from "@/lib/validations/stock-movement"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import { ArrowDownToLine, ArrowUpFromLine, RefreshCw, Loader2 } from "lucide-react"

interface StockMovementDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: () => void
}

const MOVEMENT_TYPES: { value: StockMovementType; label: string; icon: React.ReactNode }[] = [
  { value: "IN", label: "Stock In (Purchase)", icon: <ArrowDownToLine className="size-4 text-emerald-600" /> },
  { value: "OUT", label: "Stock Out (Sale/Loss)", icon: <ArrowUpFromLine className="size-4 text-rose-600" /> },
  { value: "ADJUSTMENT", label: "Adjustment (Correction)", icon: <RefreshCw className="size-4 text-amber-600" /> },
]

export function StockMovementDialog({
  open,
  onOpenChange,
  onSave,
}: StockMovementDialogProps) {
  const [form, setForm] = useState<StockMovementFormData>({
    productId: "",
    type: "IN",
    quantity: 1,
    reason: "",
  })
  const [errors, setErrors] = useState<Partial<Record<keyof StockMovementFormData, string>>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [productsList, setProductsList] = useState<Product[]>([])

  useEffect(() => {
    if (open) {
      fetch("/api/products")
        .then((r) => r.json())
        .then((json) => setProductsList(json.data || []))
        .catch(() => {})
    }
  }, [open])

  function resetForm() {
    setForm({ productId: "", type: "IN", quantity: 1, reason: "" })
    setErrors({})
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const result = stockMovementSchema.safeParse(form)
    if (!result.success) {
      const fieldErrors: typeof errors = {}
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof StockMovementFormData
        fieldErrors[field] = issue.message
      })
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)
    await fetch("/api/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })

    setIsLoading(false)
    onSave()
    resetForm()
    onOpenChange(false)
  }

  const selectedProduct = productsList.find((p) => p.id === form.productId)

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        onOpenChange(isOpen)
        if (!isOpen) resetForm()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record Stock Movement</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product Selection */}
          <div className="space-y-2">
            <Label htmlFor="productId">Product</Label>
            <Select
              value={form.productId}
              onValueChange={(value) => {
                setForm((prev) => ({ ...prev, productId: value }))
                setErrors((prev) => ({ ...prev, productId: undefined }))
              }}
            >
              <SelectTrigger id="productId">
                <SelectValue placeholder="Select a product" />
              </SelectTrigger>
              <SelectContent>
                {productsList
                  .filter((p) => p.isActive)
                  .map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name} ({product.sku})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            {errors.productId && (
              <p className="text-xs text-destructive">{errors.productId}</p>
            )}
            {selectedProduct && (
              <p className="text-xs text-muted-foreground">
                Current stock:{" "}
                <span className="font-semibold">{selectedProduct.stockQty}</span>
                {" · Threshold: "}
                <span className="font-semibold">{selectedProduct.lowStockThreshold}</span>
              </p>
            )}
          </div>

          {/* Movement Type */}
          <div className="space-y-2">
            <Label htmlFor="type">Movement Type</Label>
            <Select
              value={form.type}
              onValueChange={(value) => {
                setForm((prev) => ({ ...prev, type: value as StockMovementType }))
                setErrors((prev) => ({ ...prev, type: undefined }))
              }}
            >
              <SelectTrigger id="type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOVEMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    <span className="flex items-center gap-2">
                      {t.icon}
                      {t.label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.type && (
              <p className="text-xs text-destructive">{errors.type}</p>
            )}
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity</Label>
            <Input
              id="quantity"
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, quantity: Number(e.target.value) }))
                setErrors((prev) => ({ ...prev, quantity: undefined }))
              }}
            />
            {errors.quantity && (
              <p className="text-xs text-destructive">{errors.quantity}</p>
            )}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason</Label>
            <Textarea
              id="reason"
              placeholder={
                form.type === "IN"
                  ? "e.g. Purchase from supplier ABC"
                  : form.type === "OUT"
                    ? "e.g. Sold — Order #ORD-008"
                    : "e.g. Damaged items removed"
              }
              value={form.reason}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, reason: e.target.value }))
                setErrors((prev) => ({ ...prev, reason: undefined }))
              }}
              rows={2}
            />
            {errors.reason && (
              <p className="text-xs text-destructive">{errors.reason}</p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
              Record Movement
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
