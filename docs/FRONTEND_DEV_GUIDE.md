# StockGridApp — Frontend Developer Guide

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.2.6 |
| Language | TypeScript (strict) | 5.x |
| UI Library | React | 19 |
| Styling | Tailwind CSS | 4.x |
| Components | shadcn/ui (copy-paste) | latest |
| Data Grid | AG Grid Community | ag-grid-react |
| Validation | Zod | 4.x |
| Icons | lucide-react | latest |
| Font | Inter (variable) | Google Fonts |
| Package Manager | npm | — |

---

## Project Structure

```
src/
├── app/
│   ├── (dashboard)/          # Admin/Staff layout group
│   │   ├── layout.tsx        # Sidebar + header layout
│   │   ├── page.tsx          # Dashboard (/)
│   │   ├── products/
│   │   │   ├── page.tsx      # Product list (AG Grid + CRUD)
│   │   │   └── [id]/page.tsx # Product detail
│   │   ├── categories/page.tsx
│   │   ├── inventory/page.tsx
│   │   ├── customers/page.tsx
│   │   ├── orders/
│   │   │   ├── page.tsx      # Order list
│   │   │   ├── new/page.tsx  # Create order form
│   │   │   └── [id]/page.tsx # Order detail + status workflow
│   │   ├── invoices/page.tsx
│   │   ├── payments/page.tsx
│   │   ├── users/page.tsx
│   │   ├── settings/page.tsx
│   │   └── reports/page.tsx
│   ├── portal/               # Customer self-service
│   │   ├── layout.tsx        # Minimal header layout
│   │   ├── orders/page.tsx
│   │   ├── invoices/page.tsx
│   │   └── payments/page.tsx
│   ├── login/page.tsx        # Auth page
│   ├── layout.tsx            # Root layout (fonts, metadata)
│   ├── globals.css           # Tailwind + theme variables
│   └── page.tsx              # Redirects to dashboard
├── components/
│   ├── ui/                   # shadcn/ui primitives (Button, Card, Dialog, etc.)
│   └── shared/               # Reusable business components
│       ├── data-table.tsx            # AG Grid wrapper (DataGrid<T>)
│       ├── product-form-dialog.tsx   # Product create/edit
│       ├── category-form-dialog.tsx  # Category create/edit
│       ├── category-delete-dialog.tsx
│       ├── confirm-delete-dialog.tsx # Generic delete confirmation
│       ├── customer-form-dialog.tsx  # Customer create/edit
│       ├── stock-movement-dialog.tsx # Record stock IN/OUT/ADJ
│       ├── invoice-form-dialog.tsx   # Create invoice
│       ├── payment-form-dialog.tsx   # Record payment
│       └── user-form-dialog.tsx      # User create/edit
├── lib/
│   ├── mock-data.ts          # All mock data arrays
│   ├── types/index.ts        # TypeScript interfaces & union types
│   ├── validations/          # Zod schemas per entity
│   │   ├── auth.ts
│   │   ├── product.ts
│   │   ├── category.ts
│   │   ├── customer.ts
│   │   ├── stock-movement.ts
│   │   └── order.ts
│   └── utils.ts              # cn() helper, formatters
```

---

## Architecture Patterns

### 1. Page Structure Pattern

Every list page follows the same structure:

```tsx
"use client"

export default function EntityPage() {
  const [data, setData] = useState(initialData)      // Local state from mock
  const [formOpen, setFormOpen] = useState(false)     // Dialog visibility
  const [editing, setEditing] = useState(null)        // null = create, object = edit

  const columnDefs = useMemo(() => [...], [])         // AG Grid columns

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header with title + action button */}
      {/* Summary cards (optional) */}
      {/* DataGrid */}
      {/* Form dialog */}
    </div>
  )
}
```

### 2. DataGrid Component

Reusable AG Grid wrapper at `src/components/shared/data-table.tsx`:

```tsx
<DataGrid<Product>
  rowData={products}
  columnDefs={columnDefs}
  quickFilterPlaceholder="Search..."
  height="calc(100vh - 260px)"
  pagination={true}              // default: true
  paginationPageSize={20}        // default: 20
/>
```

**Custom Theme:** `stockGridTheme` — quartz base with blue/indigo accents, defined inside data-table.tsx.

### 3. Form Dialog Pattern

Every create/edit operation uses a Dialog component:

```tsx
<EntityFormDialog
  open={formOpen}
  onOpenChange={setFormOpen}
  entity={editingEntity}      // null = create mode, object = edit mode
  onSave={handleSave}         // async function
/>
```

Inside the dialog:
- `useEffect` populates fields when `entity` changes
- Manual or Zod validation before save
- Loading state with spinner during async save
- Auto-close + reset on success

### 4. Status Badge Pattern

All status fields use colored badge rendering via config objects:

```tsx
const STATUS_CONFIG: Record<StatusType, { label: string; className: string }> = {
  ACTIVE: { label: "Active", className: "bg-emerald-50 text-emerald-700" },
  // ...
}

// In cellRenderer:
<span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${config.className}`}>
  {config.label}
</span>
```

### 5. Summary Cards Pattern

Top-of-page KPI cards using shadcn Card:

```tsx
<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
  <Card>
    <CardContent className="flex items-center gap-3 p-4">
      <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-50">
        <Icon className="size-5 text-emerald-600" />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Label</p>
        <p className="text-xl font-bold">Value</p>
      </div>
    </CardContent>
  </Card>
</div>
```

---

## Type System

All types in `src/lib/types/index.ts`:

| Type | Fields |
|------|--------|
| `Role` | `"ADMIN" \| "STAFF"` |
| `OrderStatus` | `"DRAFT" \| "CONFIRMED" \| "DELIVERED" \| "CANCELLED"` |
| `InvoiceStatus` | `"UNPAID" \| "PARTIAL" \| "PAID"` |
| `PaymentMethod` | `"CASH" \| "UPI" \| "CARD" \| "BANK_TRANSFER"` |
| `StockMovementType` | `"IN" \| "OUT" \| "ADJUSTMENT"` |
| `Product` | id, name, sku, categoryId, category?, price, costPrice, stockQty, lowStockThreshold, imageUrl, isActive, createdAt |
| `Category` | id, name, description |
| `Customer` | id, name, phone, email, address, balance, createdAt |
| `Order` | id, orderNumber, customerId, customer?, status, subtotal, discountAmount, taxAmount, total, notes, items?, createdBy, createdAt |
| `OrderItem` | id, orderId, productId, product?, quantity, unitPrice, total |
| `Invoice` | id, invoiceNumber, orderId, order?, customerId, customer?, subtotal, taxAmount, taxRate, total, dueDate, status, createdAt |
| `Payment` | id, invoiceId, invoice?, amount, method, reference, paidAt, createdBy |
| `User` | id, name, email, role, isActive, createdAt |
| `StockMovement` | id, productId, product?, type, quantity, reason, referenceId, createdBy, createdAt |

**Important:** Optional nested objects (e.g. `items?`, `customer?`) require null-safe access (`?.`, `?? []`).

---

## Validation Schemas

Located in `src/lib/validations/`. Each entity has a Zod schema:

```tsx
// Example: src/lib/validations/product.ts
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
```

**Usage in form dialogs:**
```tsx
const result = productSchema.safeParse(data)
if (!result.success) {
  // Map result.error.issues to field errors
}
```

---

## Styling Conventions

### Tailwind Classes

- **Max widths:** `max-w-7xl` (list pages), `max-w-5xl` (users), `max-w-3xl` (settings), `max-w-4xl` (portal)
- **Spacing:** `space-y-6` for page sections, `gap-4` for grid items
- **Text sizes:** `text-2xl font-bold` (page title), `text-sm text-muted-foreground` (description)
- **Responsive grid:** `grid gap-4 sm:grid-cols-2 lg:grid-cols-4`

### Color Palette (Status)

| Context | Background | Text |
|---------|-----------|------|
| Success/Paid/Active | `bg-emerald-50` | `text-emerald-700` |
| Warning/Partial | `bg-amber-50` | `text-amber-700` |
| Error/Unpaid/Low | `bg-rose-50` | `text-rose-700` |
| Info/Confirmed | `bg-blue-50` | `text-blue-700` |
| Neutral/Draft | `bg-zinc-100` | `text-zinc-500` |
| Admin Role | `bg-purple-50` | `text-purple-700` |

### Component Height

AG Grid heights use viewport-relative calculation:
```tsx
height="calc(100vh - 260px)"   // Standard page
height="calc(100vh - 360px)"   // Page with summary cards
```

---

## Mock Data Layer

`src/lib/mock-data.ts` exports all arrays used by pages:

```tsx
import { categories, products, customers, orders, invoices, payments, users, stockMovements } from "@/lib/mock-data"
```

**Relationships are pre-resolved** — e.g., `orders[0].customer` already points to the customer object, `orders[0].items[0].product` points to the product. This simulates what Prisma's `include` would return.

---

## Adding a New Module

1. **Define the type** in `src/lib/types/index.ts`
2. **Add mock data** in `src/lib/mock-data.ts`
3. **Create validation schema** in `src/lib/validations/`
4. **Create the page** in `src/app/(dashboard)/module-name/page.tsx`
5. **Create the form dialog** in `src/components/shared/module-form-dialog.tsx`
6. **Add sidebar link** in the dashboard layout

---

## Commands

```bash
npm run dev          # Start dev server (Turbopack)
npm run build        # Production build (type checks included)
npm run lint         # ESLint
```

---

## What's Next (Backend Integration)

When connecting to the real backend:

1. Replace `useState(initialData)` with data fetched from API routes
2. Replace `await new Promise(setTimeout...)` with actual `fetch('/api/...')` calls
3. Add `src/app/api/` route handlers for each entity
4. Add Prisma schema + migrate
5. Add NextAuth or custom JWT middleware
6. Remove `src/lib/mock-data.ts` entirely

The types in `src/lib/types/index.ts` will be replaced by Prisma-generated types when the schema is added.
