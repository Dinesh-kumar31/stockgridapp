"use client"

import { useState, useEffect } from "react"
import type { Order, OrderStatus } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ShoppingCart, Package, Loader2 } from "lucide-react"

const STATUS_STYLE: Record<OrderStatus, string> = {
  DRAFT: "bg-zinc-100 text-zinc-600",
  CONFIRMED: "bg-blue-50 text-blue-700",
  DELIVERED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-red-50 text-red-700",
}

export default function PortalOrdersPage() {
  const [myOrders, setMyOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((json) => setMyOrders(json.data || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Orders</h1>
        <p className="text-sm text-muted-foreground">
          View your order history and status ({myOrders.length} orders)
        </p>
      </div>

      {myOrders.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ShoppingCart className="size-10 text-zinc-300" />
            <p className="mt-2 text-sm text-muted-foreground">No orders yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {myOrders.map((order) => (
            <Card key={order.id} className="transition-shadow hover:shadow-md">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Package className="size-4 text-zinc-400" />
                      <span className="font-mono text-sm font-bold">{order.orderNumber}</span>
                      <Badge variant="secondary" className={STATUS_STYLE[order.status]}>
                        {order.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Placed on {order.createdAt} · {(order.items ?? []).length} item{(order.items ?? []).length > 1 ? "s" : ""}
                    </p>
                  </div>
                  <span className="text-lg font-bold">₹{Number(order.total).toLocaleString()}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(order.items ?? []).slice(0, 3).map((item, i) => (
                    <span key={i} className="rounded bg-zinc-50 px-2 py-1 text-xs text-zinc-600">
                      {item.product?.name ?? "Product"} × {item.quantity}
                    </span>
                  ))}
                  {(order.items ?? []).length > 3 && (
                    <span className="text-xs text-muted-foreground">+{(order.items ?? []).length - 3} more</span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
