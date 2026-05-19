import { prisma } from "@/lib/db/prisma"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ArrowLeft, Edit, Package } from "lucide-react"
import { notFound } from "next/navigation"

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true },
  })

  if (!product) notFound()

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Back link + actions */}
      <div className="flex items-center justify-between">
        <Link
          href="/products"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to products
        </Link>
        <Button variant="outline">
          <Edit className="mr-2 size-4" />
          Edit Product
        </Button>
      </div>

      {/* Product card */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-xl bg-primary/10">
              <Package className="size-7 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold">{product.name}</h1>
              <p className="font-mono text-sm text-muted-foreground">{product.sku}</p>
            </div>
          </div>
          {product.isActive ? (
            <Badge className="bg-emerald-50 text-emerald-700">Active</Badge>
          ) : (
            <Badge variant="secondary" className="bg-zinc-100 text-zinc-500">Inactive</Badge>
          )}
        </div>

        {/* Details grid */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[
            { label: "Category", value: product.category?.name ?? "—" },
            { label: "Selling Price", value: `₹${Number(product.price).toLocaleString()}` },
            { label: "Cost Price", value: `₹${Number(product.costPrice).toLocaleString()}` },
            { label: "Margin", value: `₹${(Number(product.price) - Number(product.costPrice)).toLocaleString()}` },
            {
              label: "Stock",
              value: `${product.stockQty} units`,
              warn: product.stockQty <= product.lowStockThreshold,
            },
            { label: "Low Stock Alert", value: `Below ${product.lowStockThreshold} units` },
          ].map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {item.label}
              </p>
              <p className={`text-sm font-semibold ${"warn" in item && item.warn ? "text-rose-600" : ""}`}>
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}