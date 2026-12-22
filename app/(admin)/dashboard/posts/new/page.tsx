import { Suspense } from "react"
import { prisma } from "@/lib/prisma"
import { PostForm } from "./post-form"
import { ALL_PRODUCTS, NAV_LINKS } from "@/constants"

export default async function NewPostPage() {
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  })
  const internalLinks = [...NAV_LINKS.map(({ name, path }) => ({ label: name, href: path })), ...ALL_PRODUCTS.map(({ name, path }) => ({ label: name, href: path }))]
  return <Suspense fallback={<p role="status">Loading post editor...</p>}><PostForm categories={categories} internalLinks={internalLinks} /></Suspense>
}
