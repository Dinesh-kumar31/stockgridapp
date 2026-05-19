import { NextRequest } from "next/server"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

// GET /api/reports/sales?from=&to= — Sales report
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    const { searchParams } = new URL(request.url)
    const from = searchParams.get("from")
    const to = searchParams.get("to")

    const dateFilter: Record<string, unknown> = {}
    if (from) dateFilter.gte = new Date(from)
    if (to) dateFilter.lte = new Date(to)

    const where: Record<string, unknown> = {
      status: { in: ["CONFIRMED", "DELIVERED"] },
    }
    if (from || to) where.createdAt = dateFilter

    // Total sales
    const salesAggregate = await prisma.order.aggregate({
      where,
      _sum: { total: true, discountAmount: true, taxAmount: true },
      _count: true,
    })

    // Daily breakdown
    const orders = await prisma.order.findMany({
      where,
      select: { total: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    })

    // Group by date
    const dailySales: Record<string, { date: string; total: number; count: number }> = {}
    for (const order of orders) {
      const date = order.createdAt.toISOString().split("T")[0]
      if (!dailySales[date]) dailySales[date] = { date, total: 0, count: 0 }
      dailySales[date].total += Number(order.total)
      dailySales[date].count += 1
    }

    // Top selling products
    const topProducts = await prisma.orderItem.groupBy({
      by: ["productId"],
      where: { order: where },
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { total: "desc" } },
      take: 10,
    })

    // Enrich product names
    const productIds = topProducts.map((p) => p.productId)
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, sku: true },
    })
    const productMap = Object.fromEntries(products.map((p) => [p.id, p]))

    // Top customers by order total
    const topCustomerAgg = await prisma.order.groupBy({
      by: ["customerId"],
      where,
      _sum: { total: true },
      _count: true,
      orderBy: { _sum: { total: "desc" } },
      take: 10,
    })

    const customerIds = topCustomerAgg.map((c) => c.customerId)
    const customers = await prisma.customer.findMany({
      where: { id: { in: customerIds } },
      select: { id: true, name: true },
    })
    const customerMap = Object.fromEntries(customers.map((c) => [c.id, c]))

    const totalRevenue = Number(salesAggregate._sum.total) || 0
    const totalOrders = salesAggregate._count
    const totalDiscount = Number(salesAggregate._sum.discountAmount) || 0
    const totalTax = Number(salesAggregate._sum.taxAmount) || 0

    return apiSuccess({
      totalRevenue,
      totalOrders,
      totalDiscount,
      totalTax,
      avgOrderValue: totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0,
      dailySales: Object.values(dailySales),
      topProducts: topProducts.map((p) => ({
        name: productMap[p.productId]?.name ?? "Unknown",
        qty: p._sum.quantity ?? 0,
        revenue: Number(p._sum.total) || 0,
      })),
      topCustomers: topCustomerAgg.map((c) => ({
        name: customerMap[c.customerId]?.name ?? "Unknown",
        total: Number(c._sum.total) || 0,
        orders: c._count,
      })),
    })
  } catch (error) {
    return handleApiError(error)
  }
}
