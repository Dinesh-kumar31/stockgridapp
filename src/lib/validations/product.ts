import { z } from "zod"

export const productSchema = z.object({
  name: z.string().min(2, "Product name must be at least 2 characters"),
  sku: z.string().min(3, "SKU must be at least 3 characters"),
  categoryId: z.string().min(1, "Select a category"),
  price: z.number().positive("Price must be greater than 0"),
  costPrice: z.number().nonnegative("Cost price cannot be negative"),
  stockQty: z.number().int().nonnegative("Stock cannot be negative"),
  lowStockThreshold: z.number().int().nonnegative("Threshold cannot be negative"),
  isActive: z.boolean(),
})

export type ProductFormData = z.infer<typeof productSchema>
