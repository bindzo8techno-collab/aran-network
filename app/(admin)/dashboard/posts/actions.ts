"use server"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { requireAdmin } from "@/lib/auth-guard"

const postInputSchema = z.object({
  title: z.string().trim().min(5, "Enter a headline with at least 5 characters.").max(180),
  slug: z.string().trim().min(3, "Enter a URL slug.").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens."),
  content: z.unknown(),
  excerpt: z.string().trim().max(300),
  authorName: z.string().trim().max(100),
  categoryId: z.string(),
  featuredImage: z.string().trim().max(2048),
  imageAltText: z.string().trim().max(180),
  focusKeyword: z.string().trim().max(100),
  metaTitle: z.string().trim().max(60),
  metaDescription: z.string().trim().max(160),
  canonicalUrl: z.string().trim().max(2048),
  robots: z.enum(["index, follow", "noindex, follow", "index, nofollow"]),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
})

export type PostInput = z.infer<typeof postInputSchema>

function extractText(value: unknown): string {
  if (!value || typeof value !== "object") return ""
  const node = value as { text?: string; content?: unknown[] }
  return [node.text ?? "", ...(node.content ?? []).map(extractText)].join(" ")
}

export async function savePost(input: PostInput, postId?: number) {
  await requireAdmin()
  const parsed = postInputSchema.safeParse(input)
  if (!parsed.success) return { ok: false as const, message: parsed.error.issues[0]?.message ?? "Check the post fields." }
  const values = parsed.data
  const bodyText = extractText(values.content).trim()
  if (values.status === "PUBLISHED" && !bodyText) return { ok: false as const, message: "Add post content before publishing." }

  const categoryId = values.categoryId ? Number(values.categoryId) : null
  if (categoryId !== null && (!Number.isInteger(categoryId) || categoryId <= 0)) {
    return { ok: false as const, message: "Choose a valid category." }
  }
  if (categoryId !== null) {
    const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } })
    if (!category) return { ok: false as const, message: "The selected category no longer exists." }
  }

  let publishedAt: Date | null = null
  if (values.status === "PUBLISHED") publishedAt = new Date()

  try {
    const data = {
      title: values.title,
      slug: values.slug,
      content: JSON.stringify(values.content),
      excerpt: values.excerpt || null,
      authorName: values.authorName || "Aran Network",
      categoryId,
      featuredImage: values.featuredImage || null,
      imageAltText: values.imageAltText || null,
      focusKeyword: values.focusKeyword || null,
      metaTitle: values.metaTitle || null,
      metaDescription: values.metaDescription || null,
      canonicalUrl: values.canonicalUrl || null,
      noIndex: values.robots.startsWith("noindex"),
      status: values.status,
      publishedAt,
    }
    const post = postId
      ? await prisma.post.update({ where: { id: postId }, data, select: { id: true } })
      : await prisma.post.create({ data, select: { id: true } })
    revalidatePath("/dashboard/posts")
    revalidatePath("/dashboard")
    revalidatePath(`/blog/${values.slug}`)
    return { ok: true as const, id: post.id }
  } catch (error) {
    const message = error instanceof Error ? error.message : ""
    if (message.includes("Unique constraint") || message.includes("Post_slug_key")) {
      return { ok: false as const, message: "That URL slug is already in use." }
    }
    return { ok: false as const, message: "Could not save the post. Please try again." }
  }
}

export async function deletePost(postId: number) {
  await requireAdmin()
  if (!Number.isInteger(postId) || postId <= 0) return { ok: false as const, message: "Invalid post." }
  try {
    await prisma.post.delete({ where: { id: postId } })
  } catch {
    return { ok: false as const, message: "Could not delete the post. Please try again." }
  }
  revalidatePath("/dashboard/posts")
  revalidatePath("/dashboard")
  return { ok: true as const }
}
