"use client"

import { useState, useEffect } from "react"
import { categorySchema, type CategoryFormData } from "@/lib/validations/category"
import type { Category } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Loader2 } from "lucide-react"

interface CategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // If category is passed, we're editing. If null, we're creating.
  category: Category | null
  onSave: (data: CategoryFormData) => Promise<void>
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  onSave,
}: CategoryFormDialogProps) {
  const isEditing = category !== null

  const [formData, setFormData] = useState<CategoryFormData>({
    name: "",
    description: "",
  })
  const [errors, setErrors] = useState<Partial<Record<keyof CategoryFormData, string>>>({})
  const [isLoading, setIsLoading] = useState(false)

  // When dialog opens with a category to edit, populate the form
  useEffect(() => {
    if (open && category) {
      setFormData({ name: category.name, description: category.description })
    } else if (open) {
      setFormData({ name: "", description: "" })
    }
    setErrors({})
  }, [open, category])

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name as keyof CategoryFormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const result = categorySchema.safeParse(formData)
    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors
      setErrors({
        name: fieldErrors.name?.[0],
        description: fieldErrors.description?.[0],
      })
      return
    }

    setIsLoading(true)
    await onSave(result.data)
    setIsLoading(false)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Category" : "New Category"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the category details below."
              : "Add a new product category."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="cat-name">Name</Label>
            <Input
              id="cat-name"
              name="name"
              placeholder="e.g. Grains & Rice"
              value={formData.name}
              onChange={handleChange}
              aria-invalid={!!errors.name}
              className="h-10 bg-muted/50"
            />
            {errors.name && (
              <p className="text-xs font-medium text-destructive">{errors.name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="cat-desc">Description (optional)</Label>
            <Textarea
              id="cat-desc"
              name="description"
              placeholder="Brief description of this category"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              aria-invalid={!!errors.description}
              className="bg-muted/50 resize-none"
            />
            {errors.description && (
              <p className="text-xs font-medium text-destructive">{errors.description}</p>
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
              {isEditing ? "Save Changes" : "Create Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
