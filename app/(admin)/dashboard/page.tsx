import Link from "next/link"
import { AlertTriangle, ArrowRight, BarChart3, FileText, Gauge, Layers3 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { prisma } from "@/lib/prisma"
import { getPostSeoScore } from "@/lib/post-seo"
import { PublishingTrendChart } from "./publishing-trend-chart"
export const dynamic = "force-dynamic";
const MONTHS_TO_SHOW = 6

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date)
}

export default async function DashboardPage() {
  const posts = await prisma.post.findMany({
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      content: true,
      focusKeyword: true,
      metaDescription: true,
      publishedAt: true,
      updatedAt: true,
      category: { select: { name: true } },
    },
  })

  const scoredPosts = posts.map((post) => ({
    ...post,
    seoScore: getPostSeoScore(post),
  }))
  const publishedPosts = scoredPosts.filter((post) => post.status === "PUBLISHED")
  const draftCount = scoredPosts.filter((post) => post.status === "DRAFT").length
  const averageSeoScore = scoredPosts.length
    ? Math.round(scoredPosts.reduce((total, post) => total + post.seoScore, 0) / scoredPosts.length)
    : 0
  const seoOpportunityCount = scoredPosts.filter((post) => post.seoScore < 80).length
  const seoOpportunities = scoredPosts
    .filter((post) => post.seoScore < 80)
    .sort((a, b) => a.seoScore - b.seoScore || b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 5)

  const now = new Date()
  const monthStarts = Array.from({ length: MONTHS_TO_SHOW }, (_, index) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - MONTHS_TO_SHOW + index + 1, 1))
  )
  const publishingCounts = new Map(monthStarts.map((date) => [monthKey(date), 0]))
  for (const post of posts) {
    if (!post.publishedAt) continue
    const key = monthKey(post.publishedAt)
    if (publishingCounts.has(key)) publishingCounts.set(key, (publishingCounts.get(key) ?? 0) + 1)
  }
  const publishingTrend = monthStarts.map((date) => ({
    month: monthLabel(date),
    published: publishingCounts.get(monthKey(date)) ?? 0,
  }))

  const categoryCounts = new Map<string, number>()
  for (const post of publishedPosts) {
    const category = post.category?.name ?? "Uncategorized"
    categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1)
  }
  const categories = [...categoryCounts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5)

  const rangeLabel = `${monthLabel(monthStarts[0])} – ${monthLabel(now)} ${now.getUTCFullYear()}`

  return (
    <div className="min-h-[calc(100vh-3rem)] bg-background px-5 py-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Analytics report</h1>
            <p className="text-sm text-muted-foreground">
              Publishing activity and SEO health for your content.
            </p>
          </div>
          <Badge variant="outline">Content analytics · {rangeLabel}</Badge>
        </header>

        <section aria-label="Content overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Total posts</CardTitle>
              <CardAction><Layers3 aria-hidden="true" className="size-4 text-muted-foreground" /></CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{scoredPosts.length}</p>
              <p className="mt-1 text-xs text-muted-foreground">All content statuses</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Published posts</CardTitle>
              <CardAction><FileText aria-hidden="true" className="size-4 text-muted-foreground" /></CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{publishedPosts.length}</p>
              <p className="mt-1 text-xs text-muted-foreground">Currently live</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Drafts</CardTitle>
              <CardAction><Layers3 aria-hidden="true" className="size-4 text-muted-foreground" /></CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{draftCount}</p>
              <p className="mt-1 text-xs text-muted-foreground">Unpublished posts</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">Average SEO score</CardTitle>
              <CardAction><Gauge aria-hidden="true" className="size-4 text-muted-foreground" /></CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{averageSeoScore}<span className="text-base text-muted-foreground"> / 100</span></p>
              <p className="mt-1 text-xs text-muted-foreground">Across all posts</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">SEO opportunities</CardTitle>
              <CardAction><AlertTriangle aria-hidden="true" className="size-4 text-muted-foreground" /></CardAction>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums">{seoOpportunityCount}</p>
              <p className="mt-1 text-xs text-muted-foreground">Posts scoring below 80</p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 aria-hidden="true" className="size-4 text-muted-foreground" />
                Publishing activity
              </CardTitle>
              <CardDescription>Posts published by month over the last six months.</CardDescription>
            </CardHeader>
            <CardContent>
              <PublishingTrendChart data={publishingTrend} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Published by category</CardTitle>
              <CardDescription>Where your live content is organized.</CardDescription>
            </CardHeader>
            <CardContent>
              {categories.length ? (
                <ul className="flex flex-col gap-4">
                  {categories.map((category) => (
                    <li key={category.name} className="flex items-center justify-between gap-3">
                      <span className="truncate text-sm">{category.name}</span>
                      <Badge variant="secondary">{category.count}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No published posts to group yet.</p>
              )}
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <CardTitle>SEO opportunities</CardTitle>
              <CardDescription>Posts below 80 are the best candidates for a content review.</CardDescription>
            </div>
            <Link href="/dashboard/posts" className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
              All posts <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {seoOpportunities.length ? (
              <ul className="divide-y">
                {seoOpportunities.map((post) => (
                  <li key={post.id} className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-col gap-1">
                      <Link href={`/dashboard/posts/${post.id}/edit`} className="truncate text-sm font-medium hover:text-primary">
                        {post.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {post.status === "PUBLISHED" ? "Published" : post.status === "DRAFT" ? "Draft" : "Archived"}
                        {" · "}
                        Updated {new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" }).format(post.updatedAt)}
                      </p>
                    </div>
                    <Badge variant={post.seoScore < 60 ? "destructive" : "secondary"}>{post.seoScore} / 100</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {scoredPosts.length ? "All posts score 80 or higher." : "Create a post to see SEO opportunities."}
              </p>
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          This report uses saved post, publishing, and SEO data. Visitor and page-view analytics are not connected.
        </p>
      </div>
    </div>
  )
}
