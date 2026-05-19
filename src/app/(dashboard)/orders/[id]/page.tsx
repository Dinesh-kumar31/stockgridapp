"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import type { Order, OrderStatus, Payment } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ArrowLeft,
  CheckCircle2,
  Truck,
  XCircle,
  User,
  Calendar,
  FileText,
  Loader2,
  CreditCard,
  Banknote,
  Smartphone,
  Building2,
} from "lucide-react"
import { PageLoader } from "@/components/shared/page-loader"
import { use } from "react"

const STATUS_CONFIG: Record<OrderStatus, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-zinc-100 text-zinc-600" },
  CONFIRMED: { label: "Confirmed", className: "bg-blue-50 text-blue-700" },
  DELIVERED: { label: "Delivered", className: "bg-emerald-50 text-emerald-700" },
  CANCELLED: { label: "Cancelled", className: "bg-rose-50 text-rose-600" },
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchOrder = useCallback(() => {
    fetch(`/api/orders/${id}`)
      .then((r) => r.json())
      .then((json) => setOrder(json.data || null))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { fetchOrder() }, [fetchOrder])

  if (loading) {
    return <PageLoader message="Loading order details..." className="h-64" />
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-lg font-medium text-muted-foreground">Order not found</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link href="/orders">Back to Orders</Link>
        </Button>
      </div>
    )
  }

  const statusConfig = STATUS_CONFIG[order.status]
  const allowedTransitions = ALLOWED_TRANSITIONS[order.status]

  async function handleStatusChange(newStatus: OrderStatus) {
    setIsLoading(true)
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    })
    setIsLoading(false)
    fetchOrder()
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header with back button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/orders">
              <ArrowLeft className="size-5" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">
                {order.orderNumber}
              </h1>
              <span
                className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${statusConfig.className}`}
              >
                {statusConfig.label}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Created on {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} by {order.user?.name ?? "Unknown"}
            </p>
          </div>
        </div>

        {/* Status action buttons */}
        {allowedTransitions.length > 0 && (
          <div className="flex gap-2">
            {allowedTransitions.includes("CONFIRMED") && (
              <Button
                onClick={() => handleStatusChange("CONFIRMED")}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 size-4" />
                )}
                Confirm Order
              </Button>
            )}
            {allowedTransitions.includes("DELIVERED") && (
              <Button
                onClick={() => handleStatusChange("DELIVERED")}
                disabled={isLoading}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <Truck className="mr-2 size-4" />
                )}
                Mark Delivered
              </Button>
            )}
            {allowedTransitions.includes("CANCELLED") && (
              <Button
                variant="outline"
                onClick={() => handleStatusChange("CANCELLED")}
                disabled={isLoading}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <XCircle className="mr-2 size-4" />
                )}
                Cancel
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Order details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Line Items table */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Order Items</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-semibold">Product</TableHead>
                    <TableHead className="font-semibold">Qty</TableHead>
                    <TableHead className="font-semibold">Unit Price</TableHead>
                    <TableHead className="font-semibold">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items?.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">
                        {item.product?.name ?? "Unknown Product"}
                      </TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>₹{item.unitPrice.toLocaleString()}</TableCell>
                      <TableCell className="font-semibold">
                        ₹{item.total.toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Notes */}
          {order.notes && (
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="size-4" />
                  Notes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{order.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Summary sidebar */}
        <div className="space-y-6">
          {/* Customer info */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="size-4" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="font-medium">{order.customer?.name}</p>
              <p className="text-sm text-muted-foreground">{order.customer?.phone}</p>
              <p className="text-sm text-muted-foreground">{order.customer?.email}</p>
              <p className="text-sm text-muted-foreground">{order.customer?.address}</p>
            </CardContent>
          </Card>

          {/* Financial summary */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{order.subtotal.toLocaleString()}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Discount</span>
                  <span className="text-rose-600">
                    −₹{order.discountAmount.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Tax (GST 18%)</span>
                <span>₹{order.taxAmount.toLocaleString()}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-lg font-bold">Total</span>
                <span className="text-lg font-bold text-primary">
                  ₹{order.total.toLocaleString()}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Payment Method Info */}
          <PaymentInfoCard invoices={order.invoices ?? []} />

          {/* Status timeline */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar className="size-4" />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <TimelineEntry
                  label="Order Created"
                  date={order.createdAt}
                  active
                />
                {(order.status === "CONFIRMED" || order.status === "DELIVERED") && (
                  <TimelineEntry label="Confirmed" date={order.createdAt} active />
                )}
                {order.status === "DELIVERED" && (
                  <TimelineEntry label="Delivered" date={order.createdAt} active />
                )}
                {order.status === "CANCELLED" && (
                  <TimelineEntry label="Cancelled" date={order.createdAt} active cancelled />
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Simple timeline entry component
function TimelineEntry({
  label,
  date,
  active,
  cancelled,
}: {
  label: string
  date: string
  active?: boolean
  cancelled?: boolean
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`size-2.5 rounded-full ${
          cancelled
            ? "bg-rose-500"
            : active
              ? "bg-emerald-500"
              : "bg-zinc-200"
        }`}
      />
      <div className="flex flex-1 items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{date}</span>
      </div>
    </div>
  )
}

// Payment info card — shows payments linked to this order (via invoices)
const METHOD_ICON = {
  CASH: Banknote,
  UPI: Smartphone,
  CARD: CreditCard,
  BANK_TRANSFER: Building2,
} as const

const METHOD_LABEL = {
  CASH: "Cash",
  UPI: "UPI",
  CARD: "Card",
  BANK_TRANSFER: "Bank Transfer",
} as const

function PaymentInfoCard({ invoices }: { invoices: { payments?: Payment[] }[] }) {
  // Collect all payments from all invoices linked to this order
  const orderPayments = invoices.flatMap((inv) => inv.payments ?? [])

  if (orderPayments.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="size-4" />
            Payment Info
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No payments recorded yet</p>
        </CardContent>
      </Card>
    )
  }

  const totalPaid = orderPayments.reduce((sum, p) => sum + Number(p.amount), 0)

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <CreditCard className="size-4" />
          Payment Info
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {orderPayments.map((payment) => {
          const Icon = METHOD_ICON[payment.method]
          return (
            <div key={payment.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="size-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{METHOD_LABEL[payment.method]}</p>
                  <p className="font-mono text-xs text-muted-foreground">{payment.reference}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-emerald-600">₹{payment.amount.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">{payment.paidAt}</p>
              </div>
            </div>
          )
        })}
        <Separator />
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total Paid</span>
          <span className="font-bold text-emerald-600">₹{totalPaid.toLocaleString()}</span>
        </div>
      </CardContent>
    </Card>
  )
}
