# StockGridApp — User Guide

## Overview

StockGridApp is a lean business management application designed for small-to-medium businesses to manage their products, inventory, customers, orders, invoicing, and payments — all from a single responsive web interface.

---

## Roles & Access

| Role | Access Level |
|------|-------------|
| **Admin** | Full access: all modules, user management, settings |
| **Staff** | Operational: products, inventory, customers, orders, invoices, payments |

---

## Modules & Workflows

### 1. Dashboard (`/`)

The home screen after login. Provides at-a-glance metrics:

- **Total Revenue** — sum of all delivered orders
- **Total Orders** — count of all orders in the system
- **Active Products** — number of live catalog items
- **Low Stock Alerts** — products below their threshold

Also shows:
- **Recent Orders** — last 5 orders with status badges
- **Low Stock Items** — products needing restock attention

---

### 2. Products (`/products`)

**Purpose:** Manage your full product catalog.

| Action | How |
|--------|-----|
| View all products | Default view — sortable/filterable AG Grid table |
| Search | Use the quick-filter bar above the table |
| Filter by column | Click the filter icon in any column header |
| Add new product | Click **"Add Product"** button → fill the form |
| Edit product | Click the pencil (✏️) icon in the row → edit form opens |
| View details | Click the product name link → detail page |

**Add/Edit Product Form Fields:**
- Product Name, SKU
- Category (dropdown)
- Selling Price, Cost Price
- Initial Stock Qty, Low Stock Threshold
- Active/Inactive toggle

---

### 3. Categories (`/categories`)

**Purpose:** Organize products into groups.

| Action | How |
|--------|-----|
| Add category | Click **"Add Category"** → name + description |
| Edit | Click the ✏️ icon in the row |
| Delete | Click the 🗑️ icon → confirm deletion |

---

### 4. Inventory (`/inventory`)

**Purpose:** Monitor stock levels and record stock movements.

**Two Tabs:**

#### Tab 1: Stock Levels
- Shows current stock of every product
- Color-coded: 🟢 Green = healthy, 🔴 Red = below threshold
- Summary cards: Total SKUs, Total Units, Low Stock Count, Out of Stock

#### Tab 2: Movement Log
- History of all stock IN/OUT/ADJUSTMENT events
- Filterable by product, type, date

| Action | How |
|--------|-----|
| Record stock movement | Click **"Record Movement"** → select product, type (IN/OUT/ADJUSTMENT), quantity, reason |

---

### 5. Customers (`/customers`)

**Purpose:** Manage your customer database.

| Action | How |
|--------|-----|
| View all | AG Grid with search, sort, filter |
| Add customer | Click **"Add Customer"** → name, phone, email, address |
| Edit | Click ✏️ icon in row |
| Delete | Click 🗑️ icon → confirm |

**Summary Cards:** Total Customers, Total Outstanding Balance, Active Customers

---

### 6. Orders (`/orders`)

**Purpose:** Create and manage sales orders.

#### Order List
- AG Grid showing: Order #, Date, Customer, Items count, Total, Status
- Click order number → order detail page

#### Create Order (`/orders/new`)
1. Select a customer
2. Add line items (product + quantity)
3. Apply discount (optional)
4. Review order summary (subtotal, discount, tax, total)
5. Save as **Draft** or **Confirm** immediately

#### Order Detail (`/orders/[id]`)
- Full order information: customer, items, amounts
- **Status Workflow:** Draft → Confirmed → Delivered (or Cancelled at any stage)
- Status transition buttons appear based on current state
- Payment summary + order timeline

**Status Flow:**
```
DRAFT → CONFIRMED → DELIVERED
  ↓         ↓
CANCELLED  CANCELLED
```

---

### 7. Invoices (`/invoices`)

**Purpose:** Generate and track invoices for orders.

| Action | How |
|--------|-----|
| View all | AG Grid with status badges (Unpaid/Partial/Paid) |
| Create invoice | Click **"Create Invoice"** → select order, customer, tax rate, due date |
| Mark as paid | Click **"Mark Paid"** button on unpaid/partial rows |

**Summary Cards:** Total Invoices, Paid Amount, Unpaid Amount, Partial Count

**Create Invoice Flow:**
1. Select a confirmed/delivered order
2. Customer auto-fills from order
3. Set tax rate (default 18% GST)
4. Set due date
5. Preview calculated total → Create

---

### 8. Payments (`/payments`)

**Purpose:** Record and track incoming payments.

| Action | How |
|--------|-----|
| View all | AG Grid showing date, invoice, customer, amount, method, reference |
| Record payment | Click **"Record Payment"** → select invoice, amount, method, reference |

**Payment Methods:** Cash, UPI, Card, Bank Transfer

**Summary Cards:** Total Collected, Cash total, UPI total, Card/Bank total

---

### 9. Users (`/users`)

**Purpose:** Manage admin and staff accounts (Admin only).

| Action | How |
|--------|-----|
| View all users | AG Grid with role badges and status |
| Add user | Click **"Add User"** → name, email, role |
| Edit user | Click ✏️ icon |
| Activate/Deactivate | Click the ✓ toggle icon |

---

### 10. Reports (`/reports`)

**Purpose:** Business overview dashboard with key metrics.

**KPI Cards:**
- Total Revenue (delivered orders)
- Average Order Value
- Outstanding Amount (unpaid invoices)
- Inventory Value (stock × price)

**Detail Sections:**
- Top 5 Products by Revenue
- Top 5 Customers by Order Total
- Collection Progress Bar (collected vs outstanding)
- Stock Alerts (low stock items)

---

### 11. Settings (`/settings`)

**Purpose:** Configure business defaults (Admin only).

**Sections:**
| Section | Fields |
|---------|--------|
| Company Information | Name, Phone, Address, GST Number |
| Tax Configuration | Default GST Rate, IGST toggle |
| Invoice Settings | Prefix, Next Number, Payment Terms |
| Inventory Alerts | Low Stock Threshold, Critical Stock Threshold |

Click **"Save Settings"** to persist changes.

---

### 12. Customer Portal (`/portal/`)

**Purpose:** Customer-facing self-service view (read-only).

Customers see only their own data across three tabs:

| Tab | Shows |
|-----|-------|
| **My Orders** | Order history with status, items, amounts |
| **My Invoices** | Invoices with status, due dates, amount owed |
| **My Payments** | Payment history with method and reference |

**Navigation:** Top header bar with Orders / Invoices / Payments tabs + Sign Out link.

---

## Common UI Patterns

### Data Tables (AG Grid)
- **Column Sorting:** Click any header to sort (asc/desc)
- **Column Filtering:** Each column has its own floating filter row
- **Quick Search:** Global text search bar above every table
- **Resize Columns:** Drag column borders
- **Pagination:** Automatic for tables with many rows

### Status Badges
Color-coded pills throughout the app:
- 🟢 Green: Active, Paid, Delivered
- 🔵 Blue: Confirmed, Admin
- 🟡 Amber: Partial, Processing
- 🔴 Red: Unpaid, Cancelled, Low Stock
- ⚪ Gray: Draft, Inactive

### Form Dialogs
- All create/edit actions open as modal dialogs
- Validation errors shown inline below each field
- Loading spinner during save operations
- Cancel button always available

---

## Keyboard Shortcuts & Tips

- Use column filters for precise searches (exact match, contains, starts with)
- Click linked items (order numbers, product names) to navigate to detail pages
- The dashboard updates metrics in real-time as you add orders/payments
