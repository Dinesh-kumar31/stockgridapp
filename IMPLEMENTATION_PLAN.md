# StockGridApp - Business Management System

## Executive Summary

**StockGridApp** is a lean, full-stack business management app for order processing, customer management, product catalog, inventory/stock control, billing, and payments. Built as a **single deployable unit** — easy to run, easy to clone for new customers.

**Multi-tenant strategy (< 10 customers):** One deployment per customer. Change `TENANT_ID` + DB name in `.env`, redeploy. No shared infrastructure complexity. Revisit when customer count hits 10+.

---

## 1. User Roles (Simple)

| Role | Access |
|------|--------|
| **Admin** | Full access — manage users, settings, products, inventory, orders, reports, payments |
| **Staff** | Operational — create/view orders, manage customers, generate bills, process payments, view stock |

No Super Admin needed. You (the developer) handle deployments, DB access, and tenant switching directly.

### Access Channels

| User Type | Web App | Mobile App |
|-----------|---------|------------|
| **Admin/Staff** | Full dashboard (Next.js) | PWA (Phase 1) → React Native (future) |
| **Customers** | Self-service portal (view orders, invoices, payments) | Same PWA / native app (future) |

**Strategy**: Build responsive web app first (works on all devices). Add PWA manifest for "install on phone" experience. Native mobile app only when business demands it.

### Mobile Strategy — PWA First

| Capability | PWA (Phase 1) | Native React Native (Future) |
|-----------|---------------|------------------------------|
| Install on phone | ✅ From browser | ✅ From Play Store |
| Push notifications | ✅ Android + iOS 16.4+ | ✅ Full |
| Offline mode | ✅ Service worker cache | ✅ Full |
| Camera (barcode scan) | ✅ Yes | ✅ Yes |
| SMS / Contacts access | ❌ No | ✅ Yes |
| Bluetooth (printers) | ⚠️ Partial | ✅ Yes |
| Auto-update | ✅ Instant (no store review) | ⚠️ Store review delay |
| Development cost | 0 extra (same web code) | 2-3x (separate codebase) |
| Play Store listing | ⚠️ Via TWA wrapper | ✅ Native |

**Decision:** PWA is sufficient for StockGridApp because:
- Users are Admin/Staff (<20 people) — they don't discover the app from Play Store
- Customer portal is read-only (view orders/invoices/payments)
- Core needs: notifications + offline + camera — all PWA-capable
- One codebase = instant bug fixes for all users

**When to add React Native:**
- Customer explicitly demands Play Store app for trust
- Need Bluetooth thermal printer for billing
- Need heavy offline-first sync (large product catalogs in remote areas)
- When converting to Turborepo monorepo (`apps/web` + `apps/mobile` + `packages/shared`)

---

## 2. Core Modules

### 2.1 Auth & Users
- Email/password login with JWT (stored in httpOnly cookie)
- Admin can create/disable staff accounts
- Password reset via email

### 2.2 Customer Management
- Customer profiles (name, phone, email, address)
- Purchase history linked to customer
- Outstanding balance tracking

### 2.3 Product Management
- Products with name, SKU, category, price, cost price
- Categories (single level is fine to start)
- Product images (stored locally on disk)
- Basic variants (optional — can add later)

### 2.4 Inventory & Stock
- Stock quantity tracked per product
- Stock-in (purchase) and stock-out (sale/damage/adjustment)
- Low-stock alerts (threshold per product)
- Stock movement log (who changed what, when, why)

### 2.5 Order Management
- Create order → select customer → add products → apply discount → confirm
- Order statuses: Draft → Confirmed → Delivered → Closed / Cancelled
- Auto-deducts stock on confirmation
- Return/cancel restores stock

### 2.6 Billing & Invoices
- Auto-generate invoice from confirmed order
- Tax calculation (configurable GST/VAT %)
- Sequential invoice numbering
- PDF generation (server-side)
- Print-friendly invoice view

### 2.7 Payments
- Record payment against invoice (Cash, UPI, Card, Bank Transfer)
- Partial payments supported
- Payment status: Pending / Partial / Paid
- Outstanding balance per customer

### 2.8 Dashboard & Reports
- Today's sales, orders, revenue
- Low stock items
- Top selling products
- Outstanding payments
- Basic date-range reports (sales, inventory)

---

## 3. Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      BROWSER                             │
│                                                         │
│   Next.js App (React + Server Components)               │
│   • Dashboard, Forms, Tables, PDF viewer                │
│   • Tailwind CSS for styling                            │
│                                                         │
└───────────────────────┬─────────────────────────────────┘
                        │  HTTP (same origin)
                        ▼
┌─────────────────────────────────────────────────────────┐
│              NEXT.JS SERVER (Single Process)             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│   API Routes (/api/*)         Server Actions            │
│   ┌───────────────────────────────────────────┐         │
│   │  auth/  customers/  products/  inventory/ │         │
│   │  orders/  invoices/  payments/  reports/   │         │
│   └───────────────────────────────────────────┘         │
│                                                         │
│   Middleware: Auth check, role guard, validation        │
│                                                         │
│   Libraries:                                            │
│   • Prisma (ORM + migrations)                           │
│   • Zod (validation)                                    │
│   • @react-pdf/renderer or jsPDF (invoice PDF)          │
│   • NextAuth.js or custom JWT                           │
│                                                         │
└───────────────────────┬─────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────┐
│                    PostgreSQL                            │
│              (Single database per tenant)                │
│                                                         │
│   One DB per customer deployment:                       │
│   stockgrid_customer1, stockgrid_customer2, etc.        │
│                                                         │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                    File System                           │
│   /uploads/products/   → product images                 │
│   /uploads/invoices/   → generated PDFs (optional)      │
└─────────────────────────────────────────────────────────┘
```

### Deployment (Per Tenant)

```
┌──────────────────────────────────────────────┐
│            VPS / Cloud VM                     │
│  (e.g., DigitalOcean $6/mo, Railway, Render) │
├──────────────────────────────────────────────┤
│                                              │
│   .env.customer1:                            │
│     TENANT_ID=customer1                      │
│     DATABASE_URL=postgres://.../stockgrid_c1 │
│     APP_NAME="Customer1 Store"               │
│     NEXT_PUBLIC_BRAND="Customer1"            │
│                                              │
│   Deploy: git pull → npm run build → restart │
│                                              │
│   Scale strategy:                            │
│   • < 10 customers → separate deploys        │
│   • 10+ customers → add tenant_id column,    │
│     shared DB, single deploy                 │
│                                              │
└──────────────────────────────────────────────┘
```

---

## 4. Data Model

```
Users
├── id (uuid)
├── name
├── email (unique)
├── password_hash
├── role (ADMIN | STAFF)
├── is_active
└── created_at

Customers
├── id (uuid)
├── name
├── phone
├── email
├── address
├── balance (outstanding amount)
└── created_at

Categories
├── id
├── name
└── description

Products
├── id (uuid)
├── name
├── sku (unique)
├── category_id → Categories
├── price (selling)
├── cost_price
├── stock_qty
├── low_stock_threshold
├── image_url
├── is_active
└── created_at

StockMovements
├── id
├── product_id → Products
├── type (IN | OUT | ADJUSTMENT)
├── quantity (+ or -)
├── reason (purchase | sale | damage | return | manual)
├── reference_id (order_id or null)
├── created_by → Users
└── created_at

Orders
├── id (uuid)
├── order_number (sequential, e.g., ORD-0001)
├── customer_id → Customers
├── status (DRAFT | CONFIRMED | DELIVERED | CANCELLED)
├── subtotal
├── discount_amount
├── tax_amount
├── total
├── notes
├── created_by → Users
└── created_at

OrderItems
├── id
├── order_id → Orders
├── product_id → Products
├── quantity
├── unit_price
├── total

Invoices
├── id (uuid)
├── invoice_number (e.g., INV-2026-0001)
├── order_id → Orders
├── customer_id → Customers
├── subtotal
├── tax_amount
├── tax_rate (%)
├── total
├── due_date
├── status (UNPAID | PARTIAL | PAID)
└── created_at

Payments
├── id (uuid)
├── invoice_id → Invoices
├── amount
├── method (CASH | UPI | CARD | BANK_TRANSFER)
├── reference (transaction ID / cheque no)
├── paid_at
└── created_by → Users

Settings (key-value for tenant config)
├── id
├── key (tax_rate, business_name, address, logo_url, invoice_prefix)
└── value
```

---

## 5. Technology Stack

| Layer | Choice | Why |
|-------|--------|-----|
| **Framework** | Next.js 14+ (App Router) | Full-stack in one project, API routes + SSR + React |
| **Language** | TypeScript | Type safety across frontend & backend |
| **Styling** | Tailwind CSS + shadcn/ui | Fast UI development, no custom CSS needed |
| **Database** | PostgreSQL | Reliable, free, handles everything we need |
| **ORM** | Prisma | Type-safe queries, easy migrations, great DX |
| **Validation** | Zod | Schema validation shared between client & server |
| **Auth** | Custom JWT (jose library) | Simple, no extra dependency bloat |
| **PDF** | @react-pdf/renderer | Generate invoices server-side |
| **Deployment** | VPS + PM2 or Docker | Single container, easy to clone per tenant |

**Total core dependencies: ~8 libraries.** That's it.

---

## 6. Implementation Plan

### Phase 1: Setup & Auth (3-4 days)
- [ ] Next.js project with TypeScript, Tailwind, shadcn/ui
- [ ] PostgreSQL + Prisma schema + initial migration
- [ ] Auth (login, JWT in cookies, middleware protection)
- [ ] User management (Admin creates staff)
- [ ] Basic layout (sidebar nav, header, responsive shell)

### Phase 2: Products & Inventory (4-5 days)
- [ ] Categories CRUD
- [ ] Products CRUD with image upload
- [ ] Stock management (stock-in, stock-out, adjustments)
- [ ] Stock movement history log
- [ ] Low-stock alerts on dashboard

### Phase 3: Customers & Orders (4-5 days)
- [ ] Customer CRUD + search
- [ ] Order creation flow (select customer → add items → discounts → confirm)
- [ ] Order status management
- [ ] Auto stock deduction on order confirmation
- [ ] Order history and detail view

### Phase 4: Billing & Payments (3-4 days)
- [ ] Invoice auto-generation from orders
- [ ] Tax calculation (configurable rate from Settings)
- [ ] Invoice PDF generation
- [ ] Payment recording (multiple methods)
- [ ] Partial payment tracking
- [ ] Customer outstanding balance

### Phase 5: Dashboard & Reports (2-3 days)
- [ ] Dashboard (today's stats, charts, alerts)
- [ ] Sales report (date range filter)
- [ ] Inventory report (current stock, movements)
- [ ] Outstanding payments report
- [ ] Export to CSV

### Phase 6: Customer Portal (2-3 days)
- [ ] Customer login (separate auth flow, email/phone based)
- [ ] View own orders and order status
- [ ] View and download invoices
- [ ] View payment history and outstanding balance
- [ ] Mobile-responsive design (works as PWA)

### Phase 7: Polish & Deploy (2-3 days)
- [ ] Settings page (business name, tax rate, invoice prefix)
- [ ] PWA manifest + service worker (installable on mobile)
- [ ] Responsive design check across all pages
- [ ] Error handling & loading states
- [ ] Docker setup for deployment
- [ ] Deploy first tenant

**Total: ~4-5 weeks for a solo developer**

---

## 7. Folder Structure

```
StockGridApp/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── migrations/            # Auto-generated migrations
│   └── seed.ts                # Seed data (admin user, sample products)
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/page.tsx
│   │   ├── (portal)/          # Customer-facing portal
│   │   │   ├── layout.tsx
│   │   │   ├── orders/
│   │   │   ├── invoices/
│   │   │   └── payments/
│   │   ├── (dashboard)/       # Admin/Staff dashboard
│   │   │   ├── layout.tsx     # Sidebar + header shell
│   │   │   ├── page.tsx       # Dashboard home
│   │   │   ├── products/
│   │   │   ├── categories/
│   │   │   ├── inventory/
│   │   │   ├── customers/
│   │   │   ├── orders/
│   │   │   ├── invoices/
│   │   │   ├── payments/
│   │   │   ├── reports/
│   │   │   ├── users/
│   │   │   └── settings/
│   │   └── api/               # ← BACKEND: All API route handlers
│   │       ├── auth/
│   │       ├── customers/
│   │       ├── products/
│   │       ├── inventory/
│   │       ├── orders/
│   │       ├── invoices/
│   │       ├── payments/
│   │       └── reports/
│   ├── components/            # ← FRONTEND: UI components
│   │   ├── ui/                # shadcn/ui primitives
│   │   ├── layout/            # Sidebar, Header, etc.
│   │   └── shared/            # DataGrid, FormDialogs, etc.
│   ├── lib/
│   │   ├── db/                # ← BACKEND: Database layer
│   │   │   ├── prisma.ts      # Prisma client singleton
│   │   │   └── queries/       # Per-entity query helpers
│   │   │       ├── products.ts
│   │   │       ├── orders.ts
│   │   │       ├── customers.ts
│   │   │       └── ...
│   │   ├── api/               # ← BACKEND: API utilities
│   │   │   ├── auth.ts        # JWT helpers, middleware
│   │   │   ├── errors.ts      # API error responses
│   │   │   └── response.ts    # Typed response helpers
│   │   ├── validations/       # SHARED: Zod schemas (used by both FE + BE)
│   │   │   ├── product.ts
│   │   │   ├── order.ts
│   │   │   ├── customer.ts
│   │   │   └── ...
│   │   ├── types/             # SHARED: TypeScript interfaces
│   │   │   └── index.ts
│   │   ├── hooks/             # ← FRONTEND: React hooks
│   │   │   ├── use-api.ts     # Fetch wrapper with auth
│   │   │   └── use-toast.ts
│   │   └── utils.ts           # SHARED: Formatters, helpers
│   └── middleware.ts          # ← BACKEND: Auth + role guard
├── public/
│   ├── manifest.json          # PWA manifest
│   ├── sw.js                  # Service worker
│   └── uploads/               # Product images
├── docs/
│   ├── USER_GUIDE.md
│   └── FRONTEND_DEV_GUIDE.md
├── .env                        # Tenant-specific config
├── .env.example
├── Dockerfile
├── docker-compose.yml          # App + PostgreSQL
├── package.json
├── tsconfig.json
└── next.config.ts
```

### Directory Separation Logic

| Directory | Responsibility | Who touches it |
|-----------|---------------|----------------|
| `src/app/(dashboard)/`, `src/app/(portal)/` | Frontend pages (React components) | Frontend dev |
| `src/app/api/` | Backend route handlers | Backend dev |
| `src/components/` | UI components only | Frontend dev |
| `src/lib/db/` | Database queries, Prisma client | Backend dev |
| `src/lib/api/` | Auth, error handling, response utils | Backend dev |
| `src/lib/validations/` | Zod schemas | Both (shared) |
| `src/lib/types/` | TypeScript interfaces | Both (shared) |
| `src/lib/hooks/` | React hooks for data fetching | Frontend dev |
| `src/middleware.ts` | Request-level auth guard | Backend dev |
| `prisma/` | Schema, migrations, seed | Backend dev |

> **Why not truly separate repos?** Types and validations are shared. One PR can update an API route AND the page that calls it — ensuring they never go out of sync. When a mobile app is added later, extract `types/` and `validations/` into a `packages/shared` within a Turborepo monorepo.

---

## 8. Key API Routes

```
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me

GET    /api/users              (Admin only)
POST   /api/users              (Admin only)
PATCH  /api/users/[id]         (Admin only)

GET    /api/customers
POST   /api/customers
PATCH  /api/customers/[id]
GET    /api/customers/[id]/orders

GET    /api/categories
POST   /api/categories
PATCH  /api/categories/[id]

GET    /api/products
POST   /api/products
PATCH  /api/products/[id]
DELETE /api/products/[id]

POST   /api/inventory/adjust   (stock-in, stock-out)
GET    /api/inventory/movements
GET    /api/inventory/alerts

GET    /api/orders
POST   /api/orders
PATCH  /api/orders/[id]/status
GET    /api/orders/[id]

GET    /api/invoices
GET    /api/invoices/[id]
GET    /api/invoices/[id]/pdf

POST   /api/payments
GET    /api/payments
GET    /api/payments/outstanding

GET    /api/reports/sales?from=&to=
GET    /api/reports/inventory
GET    /api/settings
PATCH  /api/settings
```

---

## 9. Security (Pragmatic)

| Area | Approach |
|------|----------|
| Auth | JWT in httpOnly cookie, 24h expiry, refresh on activity |
| Passwords | bcrypt hashing |
| Authorization | Middleware checks role on protected routes |
| Input | Zod validation on every API input |
| SQL | Prisma ORM (parameterized by default) |
| XSS | React escaping + no dangerouslySetInnerHTML |
| File uploads | Validate file type & size, store outside public if sensitive |
| Secrets | .env file, never committed to git |

---

## 10. Multi-Tenant Strategy

```
Phase 1 (Now, < 10 customers):
  • One git repo
  • One deployment per customer (different .env)
  • Separate PostgreSQL database per customer
  • Change: TENANT_ID, DATABASE_URL, APP_NAME, branding
  • Deploy via: Docker or PM2 on same/different VPS

Phase 2 (10+ customers, future):
  • Add tenant_id column to all tables
  • Single deployment, shared database
  • Route by subdomain: customer1.stockgrid.app
  • Add Super Admin role for tenant management
  • Migrate existing data with tenant_id backfill
```

---

## 11. Decision Summary

| Decision | Choice | Reason |
|----------|--------|--------|
| Architecture | Single Next.js app (monolith) | No infra overhead, one thing to deploy |
| Separate backend? | No — but separate directories | `src/lib/db/` + `src/lib/api/` + `src/app/api/` for backend; `src/components/` + pages for frontend |
| Mobile | PWA first → React Native later | 0 extra cost, covers all current needs |
| Monorepo (future) | Turborepo when mobile added | `apps/web` + `apps/mobile` + `packages/shared` |
| Super Admin | No (for now) | Manual deploy per tenant until 10+ |
| Redis/Queue | No | Overkill — cron jobs or direct calls suffice |
| ORM | Prisma | Migrations + type safety in one tool |
| UI | shadcn/ui + AG Grid | Copy-paste components, enterprise data grid |
| Data grid | AG Grid Community (free) | Per-column filters, sorting, pagination built-in |
| State mgmt | Local useState + mock data → API fetch | No Redux/Zustand needed for this scale |
| Validation | Zod (shared FE + BE) | Same schema validates forms and API inputs |
| Play Store | TWA wrapper when needed | Same PWA code, published as Android app |

---

## Next Steps

1. ~~Confirm this plan~~ ✅ Done
2. ~~Phase 1 Frontend: scaffold project + all UI pages~~ ✅ Done
3. **Phase 1 Backend (NOW):** Prisma schema → DB migration → API routes → Auth middleware
4. Wire frontend pages to real API (replace mock data with fetch calls)
5. Phase 6: Customer portal auth + PWA manifest
6. Phase 7: Deploy first tenant (Docker + PostgreSQL)

---

## 12. Frontend Completion Status

| Module | Status | Notes |
|--------|--------|-------|
| Auth (Login) | ✅ Done | Zod validation, role selector |
| Dashboard | ✅ Done | Stat cards, recent orders, low stock alerts |
| Products | ✅ Done | AG Grid, Add/Edit/Delete with dialogs |
| Categories | ✅ Done | AG Grid, CRUD with dialogs |
| Inventory | ✅ Done | Tabs (stock levels + movements), record dialog |
| Customers | ✅ Done | AG Grid, CRUD, summary cards |
| Orders | ✅ Done | List + Create form + Detail with status workflow + payment info |
| Invoices | ✅ Done | AG Grid, Create dialog, Mark Paid/Revert actions |
| Payments | ✅ Done | AG Grid, Record Payment dialog, method breakdown |
| Users | ✅ Done | AG Grid, Add/Edit, activate/deactivate |
| Settings | ✅ Done | Company, Tax, Invoice, Inventory config form |
| Reports | ✅ Done | KPI cards, top products/customers, collection bar |
| Customer Portal | ✅ Done | Orders, Invoices, Payments (read-only) |

**All UI pages use mock data. Backend integration will replace `useState(mockData)` with API fetch calls.**

---

*Document Version: 3.0 | Updated: May 17, 2026 | Project: StockGridApp*
