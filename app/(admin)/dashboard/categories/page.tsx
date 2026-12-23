import { prisma } from "@/lib/prisma"
import { CategoryList } from "./category-list"

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      visibility: true,
      published: true,
      parent: { select: { name: true } },
      _count: { select: { posts: true, children: true } },
    },
  })

  return <CategoryList categories={categories} />
}
