"use client"

import Link from "next/link"
import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { FolderOpen, Pencil, Plus, Search, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogDescription, AlertDialogPortal, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { deleteCategory } from "./actions"

type CategoryRow = {
  id: number
  name: string
  slug: string
  description: string | null
  visibility: string
  published: boolean
  parent: { name: string } | null
  _count: { posts: number; children: number }
}

export function CategoryList({ categories }: { categories: CategoryRow[] }) {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("All categories")
  const [message, setMessage] = useState("")
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryRow | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const filtered = useMemo(() => categories.filter((category) => {
    const matchesQuery = `${category.name} ${category.slug} ${category.description ?? ""}`.toLowerCase().includes(query.toLowerCase())
    const matchesFilter = filter === "All categories" || (filter === "Published" ? category.published : !category.published)
    return matchesQuery && matchesFilter
  }), [categories, filter, query])

  function remove(category: CategoryRow) {
    setCategoryToDelete(category)
  }

  function confirmDeleteCategory() {
    if (!categoryToDelete) return
    const categoryId = categoryToDelete.id
    setCategoryToDelete(null)
    setMessage("")
    startTransition(async () => {
      const result = await deleteCategory(categoryId)
      if (!result.ok) setMessage(result.message)
      else router.refresh()
    })
  }

  return <>
    <AlertDialog open={Boolean(categoryToDelete)} onOpenChange={(open) => { if (!open) setCategoryToDelete(null) }}><AlertDialogPortal><AlertDialogBackdrop/><AlertDialogContent><AlertDialogTitle>Delete category?</AlertDialogTitle><AlertDialogDescription>{categoryToDelete ? `Delete “${categoryToDelete.name}”? Posts will remain and become uncategorized.` : "This action cannot be undone."}</AlertDialogDescription><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setCategoryToDelete(null)}>Cancel</Button><Button variant="destructive" disabled={isPending} onClick={confirmDeleteCategory}>Delete category</Button></div></AlertDialogContent></AlertDialogPortal></AlertDialog>
  <div className="min-h-[calc(100vh-3rem)] bg-white px-5 py-6 text-[#20212a] lg:px-7">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-slate-500">Manage content</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">Categories</h1><p className="mt-1 text-sm text-slate-600">Organize posts into public archive pages.</p></div><Button nativeButton={false} render={<Link href="/dashboard/categories/new"/>}><Plus/>New category</Button></div>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#c9cbe0] p-3"><div className="relative min-w-56 flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"/><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search categories…" aria-label="Search categories" className="pl-9"/></div><div className="flex items-center gap-2"><label htmlFor="category-filter" className="text-xs text-slate-600">Status</label><select id="category-filter" value={filter} onChange={(event) => setFilter(event.target.value)} className="h-9 rounded-lg border border-[#c9cbe0] bg-white px-3 text-sm"><option>All categories</option><option>Published</option><option>Draft</option></select></div></div>
    {message && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p>}
    <section className="mt-4 overflow-hidden rounded-xl border border-[#c9cbe0]">
      <div className="hidden grid-cols-[minmax(220px,1.7fr)_minmax(160px,1fr)_120px_90px_96px] gap-4 border-b bg-[#faf9ff] px-5 py-3 text-xs font-semibold text-slate-600 md:grid"><span>Category</span><span>URL path</span><span>Visibility</span><span>Posts</span><span className="text-right">Actions</span></div>
      {filtered.map((category) => <div key={category.id} className="grid gap-3 border-b px-5 py-4 last:border-b-0 md:grid-cols-[minmax(220px,1.7fr)_minmax(160px,1fr)_120px_90px_96px] md:items-center md:gap-4"><div className="min-w-0"><div className="flex items-center gap-2"><FolderOpen className="size-4 shrink-0 text-blue-700"/><Link href={`/dashboard/categories/${category.id}/edit`} className="truncate text-sm font-semibold hover:text-blue-700">{category.name}</Link><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${category.published ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-700"}`}>{category.published ? "Published" : "Draft"}</span></div><p className="ml-6 mt-1 truncate text-xs text-slate-500">{category.parent ? `Child of ${category.parent.name} · ` : ""}{category.description || "No archive description"}</p></div><p className="truncate font-mono text-xs text-blue-700">/blog/category/{category.slug}</p><span className={`w-fit rounded-full px-2.5 py-1 text-xs ${category.visibility === "PUBLIC" ? "bg-blue-50 text-blue-800" : "bg-slate-100 text-slate-700"}`}>{category.visibility === "PUBLIC" ? "Public" : "Hidden"}</span><span className="text-sm text-slate-700">{category._count.posts} posts</span><div className="flex justify-end gap-1"><Button nativeButton={false} variant="ghost" size="icon-sm" render={<Link href={`/dashboard/categories/${category.id}/edit`}/>} aria-label={`Edit ${category.name}`}><Pencil/></Button><Button variant="ghost" size="icon-sm" aria-label={`Delete ${category.name}`} disabled={isPending} onClick={() => remove(category)}><Trash2 className="text-red-700"/></Button></div></div>)}
      {filtered.length === 0 && <div className="px-6 py-14 text-center"><FolderOpen className="mx-auto size-9 text-slate-400"/><h2 className="mt-3 text-sm font-semibold">{categories.length === 0 ? "No categories yet" : "No categories match"}</h2><p className="mt-1 text-sm text-slate-600">{categories.length === 0 ? "Create a category to organize posts and publish archive pages." : "Try another search or status filter."}</p>{categories.length === 0 && <Button nativeButton={false} className="mt-4" render={<Link href="/dashboard/categories/new"/>}><Plus/>Create your first category</Button>}</div>}
    </section>
    <p className="mt-3 text-xs text-slate-500">Showing {filtered.length} of {categories.length} categories</p>
  </div>
  </>
}
