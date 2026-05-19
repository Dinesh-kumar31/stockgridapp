import { NextRequest } from "next/server"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

// GET /api/dashboard — Aggregated stats for the dashboard
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    // Total revenue from confirmed + delivered orders
    const revenueResult = await prisma.order.aggregate({
      where: { status: { in: ["CONFIRMED", "DELIVERED"] } },
      _sum: { total: true },
    })

    // Orders today
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const ordersToday = await prisma.order.count({
      where: { createdAt: { gte: today } },
    })

    // Low stock count
    const allProducts = await prisma.product.findMany({
      where: { isActive: true },
      select: { stockQty: true, lowStockThreshold: true, name: true },
    })
    const lowStockItems = allProducts.filter((p) => p.stockQty <= p.lowStockThreshold)

    // Outstanding: sum of unpaid/partial invoice totals minus payments on those invoices
    const unpaidInvoices = await prisma.invoice.aggregate({
      where: { status: { in: ["UNPAID", "PARTIAL"] } },
      _sum: { total: true },
    })
    const totalInvoiced = Number(unpaidInvoices._sum.total) || 0
    const totalPaidOnUnpaid = await prisma.payment.aggregate({
      where: { invoice: { status: { in: ["UNPAID", "PARTIAL"] } } },
      _sum: { amount: true },
    })
    const outstanding = totalInvoiced - (Number(totalPaidOnUnpaid._sum.amount) || 0)

    const customersWithBalance = await prisma.customer.count({
      where: {
        invoices: { some: { status: { in: ["UNPAID", "PARTIAL"] } } },
      },
    })

    // Recent orders
    const recentOrders = await prisma.order.findMany({
      include: { customer: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    })

    return apiSuccess({
      stats: {
        totalRevenue: Number(revenueResult._sum.total) || 0,
        ordersToday,
        lowStockCount: lowStockItems.length,
        outstanding: Math.max(0, outstanding),
        customersWithBalance,
      },
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customer: o.customer.name,
        total: Number(o.total),
        status: o.status,
      })),
      lowStockItems: lowStockItems.slice(0, 5).map((p) => ({
        name: p.name,
        stock: p.stockQty,
        threshold: p.lowStockThreshold,
      })),
    })
  } catch (error) {
    return handleApiError(error)
  }
}
