/**
 * Database Seed Script
 *
 * Creates: Admin user, sample categories, products, and settings.
 * Run: npx tsx prisma/seed.ts
 */

import "dotenv/config"
import { PrismaClient } from "../src/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"
import pg from "pg"
import { hash } from "bcryptjs"

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("🌱 Seeding database...")

  // ─── Admin User ───────────────────────────────────────────────────────────
  const adminPassword = await hash("admin123", 12)
  const admin = await prisma.user.upsert({
    where: { email: "admin@stockgrid.app" },
    update: {},
    create: {
      name: "Admin",
      email: "admin@stockgrid.app",
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  })
  console.log(`  ✓ Admin user: ${admin.email}`)

  // ─── Staff User ───────────────────────────────────────────────────────────
  const staffPassword = await hash("staff123", 12)
  const staff = await prisma.user.upsert({
    where: { email: "staff@stockgrid.app" },
    update: {},
    create: {
      name: "Staff User",
      email: "staff@stockgrid.app",
      passwordHash: staffPassword,
      role: "STAFF",
    },
  })
  console.log(`  ✓ Staff user: ${staff.email}`)

  // ─── Categories ───────────────────────────────────────────────────────────
  const categories = await Promise.all(
    [
      { name: "Electronics", description: "Electronic gadgets and devices" },
      { name: "Clothing", description: "Apparel and accessories" },
      { name: "Groceries", description: "Food and daily essentials" },
      { name: "Stationery", description: "Office and school supplies" },
    ].map((cat) =>
      prisma.category.upsert({
        where: { name: cat.name },
        update: {},
        create: cat,
      })
    )
  )
  console.log(`  ✓ ${categories.length} categories`)

  // ─── Products ─────────────────────────────────────────────────────────────
  const products = await Promise.all(
    [
      { name: "Wireless Mouse", sku: "ELEC-001", categoryId: categories[0].id, price: 599, costPrice: 350, stockQty: 45, lowStockThreshold: 10 },
      { name: "USB-C Cable", sku: "ELEC-002", categoryId: categories[0].id, price: 299, costPrice: 120, stockQty: 120, lowStockThreshold: 20 },
      { name: "Bluetooth Speaker", sku: "ELEC-003", categoryId: categories[0].id, price: 1499, costPrice: 800, stockQty: 8, lowStockThreshold: 10 },
      { name: "Cotton T-Shirt", sku: "CLTH-001", categoryId: categories[1].id, price: 499, costPrice: 200, stockQty: 60, lowStockThreshold: 15 },
      { name: "Denim Jeans", sku: "CLTH-002", categoryId: categories[1].id, price: 1299, costPrice: 600, stockQty: 30, lowStockThreshold: 10 },
      { name: "Basmati Rice 5kg", sku: "GROC-001", categoryId: categories[2].id, price: 450, costPrice: 380, stockQty: 200, lowStockThreshold: 50 },
      { name: "Cooking Oil 1L", sku: "GROC-002", categoryId: categories[2].id, price: 180, costPrice: 150, stockQty: 150, lowStockThreshold: 30 },
      { name: "Notebook A4", sku: "STAT-001", categoryId: categories[3].id, price: 60, costPrice: 30, stockQty: 500, lowStockThreshold: 50 },
      { name: "Ball Pen (Pack of 10)", sku: "STAT-002", categoryId: categories[3].id, price: 120, costPrice: 60, stockQty: 300, lowStockThreshold: 50 },
    ].map((prod) =>
      prisma.product.upsert({
        where: { sku: prod.sku },
        update: {},
        create: prod,
      })
    )
  )
  console.log(`  ✓ ${products.length} products`)

  // ─── Customers ────────────────────────────────────────────────────────────
  const customers = await Promise.all(
    [
      { name: "Rahul Sharma", phone: "9876543210", email: "rahul@example.com", address: "123 MG Road, Bangalore" },
      { name: "Priya Patel", phone: "9876543211", email: "priya@example.com", address: "456 Park Street, Mumbai" },
      { name: "Amit Singh", phone: "9876543212", email: "amit@example.com", address: "789 Civil Lines, Delhi" },
    ].map((cust) =>
      prisma.customer.create({ data: cust })
    )
  )
  console.log(`  ✓ ${customers.length} customers`)

  // ─── Settings ─────────────────────────────────────────────────────────────
  const settings = [
    { key: "business_name", value: "StockGrid Store" },
    { key: "business_address", value: "123 Business Park, City" },
    { key: "business_phone", value: "1800-123-4567" },
    { key: "tax_rate", value: "18" },
    { key: "invoice_prefix", value: "INV" },
    { key: "currency", value: "INR" },
  ]

  await Promise.all(
    settings.map((s) =>
      prisma.setting.upsert({
        where: { key: s.key },
        update: { value: s.value },
        create: s,
      })
    )
  )
  console.log(`  ✓ ${settings.length} settings`)

  console.log("\n✅ Seed complete!")
  console.log("   Login: admin@stockgrid.app / admin123")
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
