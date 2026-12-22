"use client"

import { useMemo, useState, useTransition } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { ExternalLink, FileText, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogDescription, AlertDialogPortal, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { deletePost } from "./actions"

type PostRow = {
  id: number
  title: string
  slug: string
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED"
  updatedAt: string
  publishedAt: string | null
  authorName: string | null
  featuredImage: string | null
  imageAltText: string | null
  category: { id: number; name: string } | null
  seoScore: number
}

type StatusFilter = "All" | "Published" | "Drafts"

function statusLabel(status: PostRow["status"]) {
  return status === "PUBLISHED" ? "Published" : status === "ARCHIVED" ? "Archived" : "Draft"
}

function statusClass(status: PostRow["status"]) {
  if (status === "PUBLISHED") return "bg-green-100 text-green-800"
  if (status === "ARCHIVED") return "bg-slate-100 text-slate-700"
  return "bg-violet-100 text-violet-800"
}

function formattedDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(value))
}

export function PostList({
  posts,
  categories,
  totalCount,
  publishedCount,
  draftCount,
  averageScore,
}: {
  posts: PostRow[]
  categories: Array<{ id: number; name: string }>
  totalCount: number
  publishedCount: number
  draftCount: number
  averageScore: number
}) {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<StatusFilter>("All")
  const [categoryId, setCategoryId] = useState("all")
  const [page, setPage] = useState(1)
  const [rowsPerPage, setRowsPerPage] = useState(6)
  const [message, setMessage] = useState("")
  const [postToDelete, setPostToDelete] = useState<PostRow | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  const filteredPosts = useMemo(() => posts.filter((post) => {
    const matchesQuery = `${post.title} ${post.slug} ${post.authorName ?? ""} ${post.category?.name ?? ""}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())
    const matchesStatus = status === "All" || (status === "Published" && post.status === "PUBLISHED") || (status === "Drafts" && post.status === "DRAFT")
    const matchesCategory = categoryId === "all" || String(post.category?.id ?? "") === categoryId
    return matchesQuery && matchesStatus && matchesCategory
  }), [categoryId, posts, query, status])
  const pageCount = Math.max(1, Math.ceil(filteredPosts.length / rowsPerPage))
  const currentPage = Math.min(page, pageCount)
  const visiblePosts = filteredPosts.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)

  function deleteSelected(post: PostRow) {
    setPostToDelete(post)
  }

  function confirmDeletePost() {
    if (!postToDelete) return
    const postId = postToDelete.id
    setPostToDelete(null)
    setMessage("")
    startTransition(async () => {
      const result = await deletePost(postId)
      if (!result.ok) setMessage(result.message)
      else router.refresh()
    })
  }

  return <>
  <AlertDialog open={Boolean(postToDelete)} onOpenChange={(open) => { if (!open) setPostToDelete(null) }}><AlertDialogPortal><AlertDialogBackdrop/><AlertDialogContent><AlertDialogTitle>Delete blog post?</AlertDialogTitle><AlertDialogDescription>{postToDelete ? `Delete “${postToDelete.title}”? This cannot be undone.` : "This action cannot be undone."}</AlertDialogDescription><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setPostToDelete(null)}>Cancel</Button><Button variant="destructive" disabled={isPending} onClick={confirmDeletePost}>Delete post</Button></div></AlertDialogContent></AlertDialogPortal></AlertDialog>
  <div className="min-h-[calc(100vh-3rem)] bg-white px-5 py-4 text-[#20212a] lg:px-6">
    <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight">Posts</h1><span className="rounded-full bg-violet-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">{totalCount} total</span></div><div className="flex flex-1 items-center justify-end gap-2 sm:flex-none"><div className="relative w-full max-w-64"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"/><Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} placeholder="Search posts…" aria-label="Search posts" className="h-10 pl-9"/></div><Button nativeButton={false} render={<Link href="/dashboard/posts/new"/>}><Plus/>New post</Button></div></div>

    <div className="mt-6 grid gap-4 md:grid-cols-3"><section className="rounded-xl border border-[#c9cbe0] p-6"><p className="text-xs font-semibold text-slate-600">Published posts</p><div className="mt-1 flex items-end justify-between"><strong className="text-4xl leading-none">{publishedCount}</strong><span className="text-xs text-slate-600">Live articles</span></div></section><section className="rounded-xl border border-[#c9cbe0] p-6"><p className="text-xs font-semibold text-slate-600">Drafts</p><div className="mt-1 flex items-end justify-between"><strong className="text-4xl leading-none">{draftCount}</strong><span className="text-xs text-slate-600">Unpublished posts</span></div></section><section className="rounded-xl border border-[#c9cbe0] p-6"><p className="text-xs font-semibold text-slate-600">Avg. SEO score</p><div className="mt-1 flex items-end justify-between"><strong className="text-4xl leading-none text-green-700">{averageScore}</strong><span className="text-xs text-slate-600">Across {totalCount} posts</span></div></section></div>

    <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><div className="flex rounded-lg border border-[#c9cbe0] bg-[#f4f2ff] p-1">{(["All", "Published", "Drafts"] as StatusFilter[]).map((item) => <button key={item} type="button" onClick={() => { setStatus(item); setPage(1) }} className={`rounded px-3 py-1.5 text-xs font-semibold ${status === item ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}>{item}</button>)}</div><div className="flex items-center gap-2 text-xs text-slate-600"><label htmlFor="post-category-filter">Category:</label><select id="post-category-filter" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1) }} className="h-8 min-w-36 rounded-lg border border-[#c9cbe0] bg-white px-2 text-xs"><option value="all">All categories</option>{categories.map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}</select></div></div>
    {message && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p>}

    <section className="mt-6 overflow-hidden rounded-xl border border-[#c9cbe0]"><div className="hidden grid-cols-[64px_minmax(240px,2.1fr)_minmax(120px,.8fr)_100px_100px_110px_84px] gap-4 border-b bg-[#faf9ff] px-6 py-4 text-xs font-semibold text-slate-600 lg:grid"><span>Image</span><span>Post</span><span>Category</span><span>Status</span><span>SEO score</span><span>Updated</span><span className="text-right">Actions</span></div>
      {visiblePosts.map((post) => <article key={post.id} className="grid gap-3 border-b px-5 py-4 last:border-b-0 lg:grid-cols-[64px_minmax(240px,2.1fr)_minmax(120px,.8fr)_100px_100px_110px_84px] lg:items-center lg:gap-4 lg:px-6"><div className="h-12 w-16 overflow-hidden rounded-md bg-[#f4f2ff]">{post.featuredImage ? <Image src={post.featuredImage} alt={post.imageAltText || `${post.title} featured image`} width={128} height={96} unoptimized className="size-full object-cover"/> : <span className="flex size-full items-center justify-center text-[10px] text-slate-500">No image</span>}</div><div className="min-w-0"><Link href={`/dashboard/posts/${post.id}/edit`} className="line-clamp-2 text-sm font-semibold hover:text-blue-700">{post.title}</Link><p className="mt-1 truncate font-mono text-xs text-slate-600">/blog/{post.slug} <span className="px-1">·</span>{post.authorName || "Aran Network"}</p></div><span className="text-xs">{post.category?.name ?? "Uncategorized"}</span><span className={`w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClass(post.status)}`}>{statusLabel(post.status)}</span><span className={`w-fit rounded-full px-2.5 py-1 font-mono text-xs ${post.seoScore >= 80 ? "bg-green-100 text-green-800" : post.seoScore >= 60 ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-800"}`}>{post.seoScore} / 100</span><span className="text-xs text-slate-600">{formattedDate(post.updatedAt)}</span><div className="flex justify-end gap-1"><Button nativeButton={false} variant="ghost" size="icon-sm" render={<Link href={`/dashboard/posts/${post.id}/edit`}/>} aria-label={`Edit ${post.title}`}><Pencil/></Button><Button variant="ghost" size="icon-sm" disabled={isPending} onClick={() => deleteSelected(post)} aria-label={`Delete ${post.title}`}><Trash2 className="text-red-700"/></Button></div></article>)}
      {visiblePosts.length === 0 && <div className="px-6 py-14 text-center"><FileText className="mx-auto size-9 text-slate-400"/><h2 className="mt-3 text-sm font-semibold">{posts.length ? "No posts match" : "No posts yet"}</h2><p className="mt-1 text-sm text-slate-600">{posts.length ? "Change your search or filters." : "Create a post to start building your blog."}</p>{!posts.length && <Button nativeButton={false} className="mt-4" render={<Link href="/dashboard/posts/new"/>}><Plus/>Create your first post</Button>}</div>}
      <footer className="flex flex-wrap items-center justify-between gap-3 bg-[#faf9ff] px-6 py-3 text-xs text-slate-600"><div className="flex items-center gap-4"><span>Showing {filteredPosts.length ? (currentPage - 1) * rowsPerPage + 1 : 0}–{Math.min(currentPage * rowsPerPage, filteredPosts.length)} of {filteredPosts.length} posts</span><label className="flex items-center gap-2">Rows:<select value={rowsPerPage} onChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(1) }} className="h-7 rounded-md border border-[#c9cbe0] bg-white px-2"><option value={6}>6</option><option value={10}>10</option><option value={20}>20</option></select></label></div><div className="flex items-center gap-1"><Button size="sm" variant="outline" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>‹ Previous</Button>{Array.from({ length: pageCount }, (_, index) => index + 1).slice(0, 4).map((pageNumber) => <Button key={pageNumber} size="sm" variant={pageNumber === currentPage ? "default" : "ghost"} onClick={() => setPage(pageNumber)}>{pageNumber}</Button>)}{pageCount > 4 && <span className="px-1">… {pageCount}</span>}<Button size="sm" variant="outline" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>Next ›</Button></div></footer>
    </section>
  </div>
  </>
}
