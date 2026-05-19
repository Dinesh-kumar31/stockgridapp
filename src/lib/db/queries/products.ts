/**
 * Database Query Helpers — Products
 *
 * All Prisma queries for products live here.
 * API routes import from this file, not from Prisma directly.
 * This keeps route handlers thin and queries testable.
 */

// import { prisma } from "@/lib/db/prisma"
// import type { Prisma } from "@prisma/client"

// Uncomment when Prisma schema is ready:

// export async function getProducts(options?: {
//   search?: string
//   categoryId?: string
//   isActive?: boolean
//   page?: number
//   limit?: number
// }) {
//   const { search, categoryId, isActive, page = 1, limit = 20 } = options ?? {}
//   const where: Prisma.ProductWhereInput = {
//     ...(search && { name: { contains: search, mode: "insensitive" } }),
//     ...(categoryId && { categoryId }),
//     ...(isActive !== undefined && { isActive }),
//   }
//   const [products, total] = await Promise.all([
//     prisma.product.findMany({
//       where,
//       include: { category: true },
//       orderBy: { createdAt: "desc" },
//       skip: (page - 1) * limit,
//       take: limit,
//     }),
//     prisma.product.count({ where }),
//   ])
//   return { products, total, page, limit }
// }

// export async function getProductById(id: string) {
//   return prisma.product.findUnique({
//     where: { id },
//     include: { category: true },
//   })
// }

// export async function createProduct(data: Prisma.ProductCreateInput) {
//   return prisma.product.create({ data, include: { category: true } })
// }

// export async function updateProduct(id: string, data: Prisma.ProductUpdateInput) {
//   return prisma.product.update({ where: { id }, data, include: { category: true } })
// }

// export async function deleteProduct(id: string) {
//   return prisma.product.delete({ where: { id } })
// }
