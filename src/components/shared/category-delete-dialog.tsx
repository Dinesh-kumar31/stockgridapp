"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { AlertTriangle, Loader2, Package, ArrowRight } from "lucide-react"
import Link from "next/link"

interface CategoryDeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  categoryName: string
  productNames: string[]
  onConfirm: () => Promise<void>
}

export function CategoryDeleteDialog({
  open,
  onOpenChange,
  categoryName,
  productNames,
  onConfirm,
}: CategoryDeleteDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const hasProducts = productNames.length > 0

  async function handleConfirm() {
    setIsLoading(true)
    await onConfirm()
    setIsLoading(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/10">
            <AlertTriangle className="size-6 text-destructive" />
          </div>
          <DialogTitle className="text-center">
            Delete &quot;{categoryName}&quot;?
          </DialogTitle>
          {hasProducts ? (
            <DialogDescription className="text-center">
              This category has{" "}
              <span className="font-semibold text-foreground">
                {productNames.length} {productNames.length === 1 ? "product" : "products"}
              </span>{" "}
              assigned to it. You need to move them first.
            </DialogDescription>
          ) : (
            <DialogDescription className="text-center">
              This will permanently delete this category. This action cannot be undone.
            </DialogDescription>
          )}
        </DialogHeader>

        {/* Show which products are in this category */}
        {hasProducts && (
          <div className="rounded-lg border bg-muted/50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Products in this category
            </p>
            <ul className="space-y-1.5">
              {productNames.map((name) => (
                <li key={name} className="flex items-center gap-2 text-sm">
                  <Package className="size-3.5 text-muted-foreground" />
                  {name}
                </li>
              ))}
            </ul>
          </div>
        )}

        <DialogFooter className="flex-row justify-center gap-2 sm:justify-center">
          {hasProducts ? (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button asChild>
                <Link href="/products">
                  Go to Products
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirm}
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
                Delete Category
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
