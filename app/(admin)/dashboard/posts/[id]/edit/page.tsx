import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { PostForm } from "../../new/post-form"
import { ALL_PRODUCTS, NAV_LINKS } from "@/constants"

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const [post, categories] = await Promise.all([
    prisma.post.findUnique({ where: { id } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ])
  if (!post) notFound()

  const internalLinks = [...NAV_LINKS.map(({ name, path }) => ({ label: name, href: path })), ...ALL_PRODUCTS.map(({ name, path }) => ({ label: name, href: path }))]
  return <PostForm post={post} categories={categories} internalLinks={internalLinks} />
}
