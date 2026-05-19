import { z } from "zod"

// Schema for a single line item in an order
export const orderItemSchema = z.object({
  productId: z.string().min(1, "Select a product"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0),
})

// Schema for creating/editing an order
export const orderSchema = z.object({
  customerId: z.string().min(1, "Select a customer"),
  items: z.array(orderItemSchema).min(1, "Add at least one product"),
  discountAmount: z.coerce.number().min(0, "Discount cannot be negative").default(0),
  notes: z.string().optional().default(""),
})

export type OrderItemFormData = z.infer<typeof orderItemSchema>
export type OrderFormData = z.infer<typeof orderSchema>
