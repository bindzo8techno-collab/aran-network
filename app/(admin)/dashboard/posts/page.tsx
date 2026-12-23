import { prisma } from "@/lib/prisma"
import { getPostSeoScore } from "@/lib/post-seo"
import { PostList } from "./post-list"
export const dynamic = "force-dynamic";

export default async function PostsPage() {
  const [records, totalCount, publishedCount, draftCount, categories] = await Promise.all([
    prisma.post.findMany({
      orderBy: { updatedAt: "desc" },
      include: { category: { select: { id: true, name: true } } },
    }),
    prisma.post.count(),
    prisma.post.count({ where: { status: "PUBLISHED" } }),
    prisma.post.count({ where: { status: "DRAFT" } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ])
  const posts = records.map((post) => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    status: post.status,
    updatedAt: post.updatedAt.toISOString(),
    publishedAt: post.publishedAt?.toISOString() ?? null,
    authorName: post.authorName,
    featuredImage: post.featuredImage,
    imageAltText: post.imageAltText,
    category: post.category,
    seoScore: getPostSeoScore(post),
  }))
  const averageScore = posts.length ? Math.round(posts.reduce((total, post) => total + post.seoScore, 0) / posts.length) : 0
  return <PostList posts={posts} categories={categories} totalCount={totalCount} publishedCount={publishedCount} draftCount={draftCount} averageScore={averageScore} />
}
