"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import type { Customer, Product, OrderStatus } from "@/lib/types"
import { orderSchema, type OrderFormData } from "@/lib/validations/order"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ArrowLeft,
  Plus,
  Trash2,
  ShoppingCart,
  Loader2,
} from "lucide-react"
import Link from "next/link"

const TAX_RATE = 0.18

interface LineItem {
  id: string
  productId: string
  quantity: number
  unitPrice: number
}

export default function NewOrderPage() {
  const router = useRouter()
  const [customerId, setCustomerId] = useState("")
  const [lineItems, setLineItems] = useState<LineItem[]>([
    { id: crypto.randomUUID(), productId: "", quantity: 1, unitPrice: 0 },
  ])
  const [discountAmount, setDiscountAmount] = useState(0)
  const [notes, setNotes] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [products, setProducts] = useState<Product[]>([])

  useEffect(() => {
    Promise.all([
      fetch("/api/customers").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ]).then(([custJson, prodJson]) => {
      setCustomers(custJson.data || [])
      setProducts(prodJson.data || [])
    }).catch(() => {})
  }, [])

  // Derived calculations
  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  )
  const taxAmount = (subtotal - discountAmount) * TAX_RATE
  const total = subtotal - discountAmount + taxAmount

  // Add a new empty line item
  function addLineItem() {
    setLineItems((prev) => [
      ...prev,
      { id: crypto.randomUUID(), productId: "", quantity: 1, unitPrice: 0 },
    ])
  }

  // Remove a line item
  function removeLineItem(id: string) {
    if (lineItems.length === 1) return // Keep at least one
    setLineItems((prev) => prev.filter((item) => item.id !== id))
  }

  // Update a line item's product selection
  function updateProduct(id: string, productId: string) {
    const product = products.find((p) => p.id === productId)
    setLineItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, productId, unitPrice: product?.price ?? 0 }
          : item
      )
    )
    setErrors((prev) => ({ ...prev, items: "" }))
  }

  // Update a line item's quantity
  function updateQuantity(id: string, quantity: number) {
    setLineItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    )
  }

  // Validate and submit
  async function handleSubmit(saveAs: OrderStatus) {
    // Build the form data for Zod validation
    const formData: OrderFormData = {
      customerId,
      items: lineItems.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
      discountAmount,
      notes,
    }

    const result = orderSchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      result.error.issues.forEach((issue) => {
        const path = issue.path.join(".")
        fieldErrors[path] = issue.message
      })
      setErrors(fieldErrors)
      return
    }

    setIsLoading(true)

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...result.data, taxAmount, status: saveAs }),
    })

    if (!res.ok) {
      const errorData = await res.json().catch(() => null)
      setErrors({ general: errorData?.error || "Failed to create order" })
      setIsLoading(false)
      return
    }

    setIsLoading(false)
    router.push("/orders")
  }

  // Get available stock for a product
  function getAvailableStock(productId: string): number {
    const product = products.find((p) => p.id === productId)
    return product?.stockQty ?? 0
  }

  // Selected customer info
  const selectedCustomer = customers.find((c) => c.id === customerId)

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/orders">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Create New Order</h1>
          <p className="text-sm text-muted-foreground">
            Select a customer, add products, and place the order
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column — Form (2/3 width) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Customer Selection */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Customer</CardTitle>
            </CardHeader>
            <CardContent>
              <Select
                value={customerId}
                onValueChange={(value) => {
                  setCustomerId(value)
                  setErrors((prev) => ({ ...prev, customerId: "" }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} — {c.phone}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.customerId && (
                <p className="mt-2 text-xs text-destructive">{errors.customerId}</p>
              )}
              {selectedCustomer && selectedCustomer.balance > 0 && (
                <p className="mt-2 text-xs text-amber-600">
                  ⚠️ This customer has an outstanding balance of ₹{selectedCustomer.balance.toLocaleString()}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Line Items */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle className="text-base">Products</CardTitle>
              <Button variant="outline" size="sm" onClick={addLineItem}>
                <Plus className="mr-1.5 size-3.5" />
                Add Item
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Column headers */}
              <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_auto] gap-3 text-xs font-semibold text-muted-foreground sm:grid">
                <span>Product</span>
                <span>Qty</span>
                <span>Price</span>
                <span>Line Total</span>
                <span></span>
              </div>

              {lineItems.map((item, index) => {
                const lineTotal = item.quantity * item.unitPrice
                const stock = getAvailableStock(item.productId)
                const overStock = item.productId && item.quantity > stock

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-center sm:border-0 sm:bg-transparent sm:p-0"
                  >
                    {/* Product selector */}
                    <div>
                      <Select
                        value={item.productId}
                        onValueChange={(value) => updateProduct(item.id, value)}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products
                            .filter((p) => p.isActive)
                            .map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name} (₹{p.price})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      {item.productId && (
                        <p className={`mt-1 text-xs ${overStock ? "text-rose-500" : "text-muted-foreground"}`}>
                          Stock: {stock} {overStock && "— exceeds available!"}
                        </p>
                      )}
                    </div>

                    {/* Quantity */}
                    <Input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateQuantity(item.id, Math.max(1, Number(e.target.value)))
                      }
                    />

                    {/* Unit price (auto-filled, editable for override) */}
                    <Input
                      type="number"
                      min={0}
                      value={item.unitPrice}
                      onChange={(e) =>
                        setLineItems((prev) =>
                          prev.map((i) =>
                            i.id === item.id
                              ? { ...i, unitPrice: Number(e.target.value) }
                              : i
                          )
                        )
                      }
                      className="font-mono"
                    />

                    {/* Line total */}
                    <p className="flex items-center font-semibold">
                      ₹{lineTotal.toLocaleString()}
                    </p>

                    {/* Remove button */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      onClick={() => removeLineItem(item.id)}
                      disabled={lineItems.length === 1}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )
              })}

              {errors.items && (
                <p className="text-xs text-destructive">{errors.items}</p>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Any special instructions (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </CardContent>
          </Card>
        </div>

        {/* Right column — Order Summary (1/3 width) */}
        <div className="lg:sticky lg:top-6">
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShoppingCart className="size-4" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Subtotal */}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">₹{subtotal.toLocaleString()}</span>
              </div>

              {/* Discount */}
              <div className="flex items-center justify-between gap-2">
                <Label className="text-sm text-muted-foreground">Discount</Label>
                <div className="relative w-28">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    type="number"
                    min={0}
                    max={subtotal}
                    value={discountAmount}
                    onChange={(e) =>
                      setDiscountAmount(Math.max(0, Number(e.target.value)))
                    }
                    className="h-8 pl-6 text-right font-mono text-sm"
                  />
                </div>
              </div>

              {/* Tax */}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Tax (GST {TAX_RATE * 100}%)
                </span>
                <span className="font-medium">₹{taxAmount.toFixed(2)}</span>
              </div>

              <Separator />

              {/* Total */}
              <div className="flex justify-between">
                <span className="text-lg font-bold">Total</span>
                <span className="text-lg font-bold text-primary">
                  ₹{total.toFixed(2)}
                </span>
              </div>

              <Separator />

              {/* Error message */}
              {errors.general && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
                  {errors.general}
                </p>
              )}

              {/* Action buttons */}
              <div className="space-y-2">
                <Button
                  className="w-full"
                  onClick={() => handleSubmit("CONFIRMED")}
                  disabled={isLoading}
                >
                  {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
                  Confirm Order
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => handleSubmit("DRAFT")}
                  disabled={isLoading}
                >
                  Save as Draft
                </Button>
              </div>

              {lineItems.some(
                (item) => item.productId && item.quantity > getAvailableStock(item.productId)
              ) && (
                <p className="text-xs text-rose-500">
                  ⚠️ Some items exceed available stock. Confirming will still create the order.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
