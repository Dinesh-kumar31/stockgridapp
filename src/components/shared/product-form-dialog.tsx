"use client"

import { useState, useEffect } from "react"
import type { Product, Category } from "@/lib/types"
import { productSchema, type ProductFormData } from "@/lib/validations/product"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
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

interface ProductFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: Product | null
  onSave: (data: ProductFormData) => Promise<void>
}

export function ProductFormDialog({ open, onOpenChange, product, onSave }: ProductFormDialogProps) {
  const [name, setName] = useState("")
  const [sku, setSku] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [price, setPrice] = useState(0)
  const [costPrice, setCostPrice] = useState(0)
  const [stockQty, setStockQty] = useState(0)
  const [lowStockThreshold, setLowStockThreshold] = useState(10)
  const [isActive, setIsActive] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])

  const isEditing = product !== null

  useEffect(() => {
    if (open) {
      fetch("/api/categories")
        .then((r) => r.json())
        .then((json) => setCategories(json.data || []))
        .catch(() => {})
    }
  }, [open])

  useEffect(() => {
    if (product) {
      setName(product.name)
      setSku(product.sku)
      setCategoryId(product.categoryId)
      setPrice(product.price)
      setCostPrice(product.costPrice)
      setStockQty(product.stockQty)
      setLowStockThreshold(product.lowStockThreshold)
      setIsActive(product.isActive)
    } else {
      setName("")
      setSku("")
      setCategoryId("")
      setPrice(0)
      setCostPrice(0)
      setStockQty(0)
      setLowStockThreshold(10)
      setIsActive(true)
    }
    setErrors({})
  }, [product, open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const data: ProductFormData = {
      name,
      sku,
      categoryId,
      price,
      costPrice,
      stockQty,
      lowStockThreshold,
      isActive,
    }

    const result = productSchema.safeParse(data)
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        fieldErrors[issue.path[0] as string] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)
    await onSave(result.data)
    setIsLoading(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Product" : "Add Product"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Product Name</Label>
              <Input
                value={name}
                onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: "" })) }}
                placeholder="e.g. Basmati Rice 5kg"
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label>SKU</Label>
              <Input
                value={sku}
                onChange={(e) => { setSku(e.target.value); setErrors((p) => ({ ...p, sku: "" })) }}
                placeholder="e.g. RIC-BAS-5K"
              />
              {errors.sku && <p className="text-xs text-destructive">{errors.sku}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setErrors((p) => ({ ...p, categoryId: "" })) }}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.categoryId && <p className="text-xs text-destructive">{errors.categoryId}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Selling Price (₹)</Label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={price || ""}
                onChange={(e) => { setPrice(Number(e.target.value)); setErrors((p) => ({ ...p, price: "" })) }}
              />
              {errors.price && <p className="text-xs text-destructive">{errors.price}</p>}
            </div>
            <div className="space-y-2">
              <Label>Cost Price (₹)</Label>
              <Input
                type="number"
                min={0}
                step={0.01}
                value={costPrice || ""}
                onChange={(e) => { setCostPrice(Number(e.target.value)); setErrors((p) => ({ ...p, costPrice: "" })) }}
              />
              {errors.costPrice && <p className="text-xs text-destructive">{errors.costPrice}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Initial Stock Qty</Label>
              <Input
                type="number"
                min={0}
                value={stockQty || ""}
                onChange={(e) => { setStockQty(Number(e.target.value)); setErrors((p) => ({ ...p, stockQty: "" })) }}
              />
              {errors.stockQty && <p className="text-xs text-destructive">{errors.stockQty}</p>}
            </div>
            <div className="space-y-2">
              <Label>Low Stock Threshold</Label>
              <Input
                type="number"
                min={0}
                value={lowStockThreshold || ""}
                onChange={(e) => { setLowStockThreshold(Number(e.target.value)); setErrors((p) => ({ ...p, lowStockThreshold: "" })) }}
              />
              {errors.lowStockThreshold && <p className="text-xs text-destructive">{errors.lowStockThreshold}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Switch checked={isActive} onCheckedChange={setIsActive} />
            <Label>Active (visible in catalog)</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
              {isEditing ? "Update Product" : "Add Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
