import { prisma } from "@/lib/prisma"
import { CategoryForm } from "../category-form"

export default async function NewCategoryPage() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, parentId: true },
  })
  return <CategoryForm categories={categories} />
}
