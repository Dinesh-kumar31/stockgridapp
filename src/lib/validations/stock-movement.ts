import { z } from "zod"

export const stockMovementSchema = z.object({
  productId: z.string().min(1, "Select a product"),
  type: z.enum(["IN", "OUT", "ADJUSTMENT"], {
    message: "Select movement type",
  }),
  quantity: z.coerce
    .number()
    .int("Must be a whole number")
    .min(1, "Quantity must be at least 1"),
  reason: z.string().min(3, "Reason must be at least 3 characters"),
})

export type StockMovementFormData = z.infer<typeof stockMovementSchema>
