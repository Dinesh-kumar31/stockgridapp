import { z } from "zod"

export const categorySchema = z.object({
  name: z
    .string()
    .min(1, "Category name is required")
    .max(50, "Category name must be 50 characters or less"),
  description: z
    .string()
    .max(200, "Description must be 200 characters or less")
    .optional()
    .default(""),
})

export type CategoryFormData = z.infer<typeof categorySchema>
