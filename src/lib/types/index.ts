// These types mirror the Prisma models from IMPLEMENTATION_PLAN.md
// When you add Prisma later, these get replaced by generated types

export type Role = "ADMIN" | "STAFF"

export type OrderStatus = "DRAFT" | "CONFIRMED" | "DELIVERED" | "CANCELLED"

export type InvoiceStatus = "UNPAID" | "PARTIAL" | "PAID"

export type PaymentMethod = "CASH" | "UPI" | "CARD" | "BANK_TRANSFER"

export type StockMovementType = "IN" | "OUT" | "ADJUSTMENT"

export interface User {
  id: string
  name: string
  email: string
  role: Role
  isActive: boolean
  createdAt: string
}

export interface Category {
  id: string
  name: string
  description: string
}

export interface Product {
  id: string
  name: string
  sku: string
  categoryId: string
  category?: Category
  price: number
  costPrice: number
  stockQty: number
  lowStockThreshold: number
  imageUrl: string | null
  isActive: boolean
  createdAt: string
}

export interface Customer {
  id: string
  name: string
  phone: string
  email: string
  address: string
  balance: number
  createdAt: string
}

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  product?: Product
  quantity: number
  unitPrice: number
  total: number
}

export interface Order {
  id: string
  orderNumber: string
  customerId: string
  customer?: Customer
  status: OrderStatus
  subtotal: number
  discountAmount: number
  taxAmount: number
  total: number
  notes: string
  items?: OrderItem[]
  invoices?: Invoice[]
  createdBy: string
  user?: { name: string }
  createdAt: string
  updatedAt?: string
}

export interface Invoice {
  id: string
  invoiceNumber: string
  orderId: string
  order?: Order
  customerId: string
  customer?: Customer
  subtotal: number
  taxAmount: number
  taxRate: number
  total: number
  dueDate: string
  status: InvoiceStatus
  payments?: Payment[]
  createdAt: string
}

export interface Payment {
  id: string
  invoiceId: string
  invoice?: Invoice
  amount: number
  method: PaymentMethod
  reference: string
  paidAt: string
  createdBy: string
  user?: { name: string }
}

export interface StockMovement {
  id: string
  productId: string
  product?: Product
  type: StockMovementType
  quantity: number
  reason: string
  referenceId: string | null
  createdBy: string
  user?: { name: string }
  createdAt: string
}