import { NextRequest } from "next/server"
import { prisma } from "@/lib/db/prisma"
import { getCurrentUser } from "@/lib/api/auth"
import { handleApiError, ApiError } from "@/lib/api/errors"
import { apiSuccess } from "@/lib/api/response"

// GET /api/reports/inventory — Inventory summary report
export async function GET(request: NextRequest) {
  try {
    const payload = await getCurrentUser(request)
    if (!payload) throw new ApiError("Unauthorized", 401)

    // Overall inventory stats
    const stats = await prisma.product.aggregate({
      where: { isActive: true },
      _sum: { stockQty: true },
      _count: true,
    })

    // Low stock products
    const allActive = await prisma.product.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: { stockQty: "asc" },
    })

    const lowStock = allActive.filter((p) => p.stockQty <= p.lowStockThreshold)

    // Out of stock
    const outOfStock = await prisma.product.findMany({
      where: { isActive: true, stockQty: { lte: 0 } },
      select: { id: true, name: true, sku: true },
    })

    // Inventory value (sum of stockQty * costPrice)
    const products = await prisma.product.findMany({
      where: { isActive: true },
      select: { stockQty: true, costPrice: true, price: true },
    })

    const totalCostValue = products.reduce(
      (sum, p) => sum + p.stockQty * Number(p.costPrice),
      0
    )
    const totalRetailValue = products.reduce(
      (sum, p) => sum + p.stockQty * Number(p.price),
      0
    )

    // Payment collection stats
    const paidInvoices = await prisma.invoice.aggregate({
      where: { status: "PAID" },
      _sum: { total: true },
    })
    const unpaidInvoices = await prisma.invoice.aggregate({
      where: { status: { in: ["UNPAID", "PARTIAL"] } },
      _sum: { total: true },
    })
    // Subtract partial payments already made on unpaid/partial invoices
    const partialPayments = await prisma.payment.aggregate({
      where: { invoice: { status: { in: ["UNPAID", "PARTIAL"] } } },
      _sum: { amount: true },
    })

    const totalCollected = Number(paidInvoices._sum.total) || 0
    const totalOutstanding = (Number(unpaidInvoices._sum.total) || 0) - (Number(partialPayments._sum.amount) || 0)

    return apiSuccess({
      inventoryValue: totalCostValue,
      retailValue: totalRetailValue,
      lowStockCount: lowStock.length,
      outOfStockCount: outOfStock.length,
      totalCollected,
      totalOutstanding,
      lowStockProducts: lowStock.map((p) => ({
        id: p.id,
        name: p.name,
        stockQty: p.stockQty,
      })),
    })
  } catch (error) {
    return handleApiError(error)
  }
}
