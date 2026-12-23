"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { requireAdmin } from "@/lib/auth-guard"

const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a category name.").max(80),
  slug: z.string().trim().min(2, "Enter a URL slug.").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens."),
  description: z.string().trim().max(240, "Use 240 characters or fewer."),
  parentId: z.string(),
  visibility: z.enum(["PUBLIC", "HIDDEN"]),
  layout: z.enum(["GRID_3", "GRID_2", "LIST"]),
  published: z.boolean(),
  metaTitle: z.string().trim().max(60, "Keep the SEO title within 60 characters."),
  metaDescription: z.string().trim().max(160, "Keep the meta description within 160 characters."),
  robots: z.enum(["index, follow", "noindex, follow", "index, nofollow"]),
})

export type CategoryInput = z.infer<typeof categorySchema>

export async function saveCategory(input: CategoryInput, categoryId?: number) {
  await requireAdmin()
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false as const, message: parsed.error.issues[0]?.message ?? "Check the category fields." }
  }
  const data = parsed.data
  const parentId = data.parentId ? Number(data.parentId) : null
  if (parentId !== null && (!Number.isInteger(parentId) || parentId <= 0)) {
    return { ok: false as const, message: "Choose a valid parent category." }
  }
  if (categoryId && parentId === categoryId) {
    return { ok: false as const, message: "A category cannot be its own parent." }
  }
  if (parentId !== null) {
    let ancestorId: number | null = parentId
    const seen = new Set<number>()
    while (ancestorId !== null && !seen.has(ancestorId)) {
      if (ancestorId === categoryId) {
        return { ok: false as const, message: "A category cannot be nested beneath one of its descendants." }
      }
      seen.add(ancestorId)
      const ancestor: { parentId: number | null } | null = await prisma.category.findUnique({
        where: { id: ancestorId },
        select: { parentId: true },
      })
      if (!ancestor) return { ok: false as const, message: "The selected parent category no longer exists." }
      ancestorId = ancestor.parentId
    }
  }

  try {
    const categoryData = {
      name: data.name,
      slug: data.slug,
      description: data.description || null,
      parentId,
      visibility: data.visibility,
      layout: data.layout,
      published: data.published,
      metaTitle: data.metaTitle || null,
      metaDescription: data.metaDescription || null,
      robots: data.robots,
    }
    if (categoryId) {
      await prisma.category.update({ where: { id: categoryId }, data: categoryData })
    } else {
      await prisma.category.create({ data: categoryData })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    if (message.includes("Category_name_key") || message.includes("Category_slug_key") || message.includes("Unique constraint")) {
      return { ok: false as const, message: "That category name or URL slug is already in use." }
    }
    return { ok: false as const, message: "Could not save the category. Please try again." }
  }

  revalidatePath("/dashboard/categories")
  revalidatePath("/dashboard")
  revalidatePath("/categories")
  return { ok: true as const }
}

export async function deleteCategory(categoryId: number) {
  await requireAdmin()
  if (!Number.isInteger(categoryId) || categoryId <= 0) return { ok: false as const, message: "Invalid category." }
  try {
    await prisma.category.delete({ where: { id: categoryId } })
  } catch {
    return { ok: false as const, message: "Could not delete the category. Please try again." }
  }
  revalidatePath("/dashboard/categories")
  revalidatePath("/dashboard")
  revalidatePath("/categories")
  return { ok: true as const }
}
