import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { CategoryForm } from "../../category-form"

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const [category, categories] = await Promise.all([
    prisma.category.findUnique({ where: { id }, include: { _count: { select: { posts: true } } } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, parentId: true } }),
  ])
  if (!category) notFound()

  return <CategoryForm category={category} categories={categories} />
}
