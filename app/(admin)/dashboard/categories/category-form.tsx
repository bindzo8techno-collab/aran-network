"use client"

import { useMemo, useState, useTransition } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, Check, Cloud, Eye, TriangleAlert } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { AlertDialog, AlertDialogBackdrop, AlertDialogContent, AlertDialogDescription, AlertDialogPortal, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { saveCategory, type CategoryInput } from "./actions"

type CategoryOption = { id: number; name: string; parentId: number | null }
type CategoryRecord = {
  id: number
  name: string
  slug: string
  description: string | null
  parentId: number | null
  visibility: string
  layout: string
  published: boolean
  metaTitle: string | null
  metaDescription: string | null
  robots: string
  _count?: { posts: number }
}

const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a category name.").max(80),
  slug: z.string().trim().min(2, "Enter a URL slug.").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens."),
  description: z.string().max(240, "Use 240 characters or fewer."),
  parentId: z.string(),
  visibility: z.enum(["PUBLIC", "HIDDEN"]),
  layout: z.enum(["GRID_3", "GRID_2", "LIST"]),
  published: z.boolean(),
  metaTitle: z.string().max(60, "Keep the SEO title within 60 characters."),
  metaDescription: z.string().max(160, "Keep the meta description within 160 characters."),
  robots: z.enum(["index, follow", "noindex, follow", "index, nofollow"]),
})

const blankCategory: CategoryInput = {
  name: "",
  slug: "",
  description: "",
  parentId: "",
  visibility: "PUBLIC",
  layout: "GRID_3",
  published: true,
  metaTitle: "",
  metaDescription: "",
  robots: "index, follow",
}

function slugify(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export function CategoryForm({ category, categories }: { category?: CategoryRecord; categories: CategoryOption[] }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [errorMessage, setErrorMessage] = useState("")
  const [showDiscardDialog, setShowDiscardDialog] = useState(false)
  const [slugEdited, setSlugEdited] = useState(Boolean(category?.slug))
  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: category ? {
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      parentId: category.parentId ? String(category.parentId) : "",
      visibility: category.visibility as CategoryInput["visibility"],
      layout: category.layout as CategoryInput["layout"],
      published: category.published,
      metaTitle: category.metaTitle ?? "",
      metaDescription: category.metaDescription ?? "",
      robots: category.robots as CategoryInput["robots"],
    } : blankCategory,
    mode: "onBlur",
  })

  const name = form.watch("name")
  const slug = form.watch("slug")
  const description = form.watch("description")
  const metaTitle = form.watch("metaTitle")
  const metaDescription = form.watch("metaDescription")
  const visibility = form.watch("visibility")
  const published = form.watch("published")
  const robots = form.watch("robots")
  const previewTitle = metaTitle.trim() || `${name.trim()} Guides | Aran Network Blog`
  const previewDescription = metaDescription.trim() || description.trim()
  const checks = useMemo(() => [
    { label: "Clean, keyword-focused category slug", passed: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) },
    { label: "Custom archive meta title & description configured", passed: Boolean(metaTitle.trim() && metaDescription.trim() && metaTitle.length <= 60 && metaDescription.length <= 160) },
    { label: "Included in XML sitemap (index, follow)", passed: published && visibility === "PUBLIC" && robots === "index, follow" },
  ], [metaDescription, metaTitle, published, robots, slug, visibility])
  const score = Math.round(checks.filter((check) => check.passed).length / checks.length * 100)

  function onSubmit(values: CategoryInput) {
    setErrorMessage("")
    startTransition(async () => {
      const result = await saveCategory(values, category?.id)
      if (!result.ok) {
        setErrorMessage(result.message)
        return
      }
      router.push("/dashboard/categories")
      router.refresh()
    })
  }

  function discard() {
    if (form.formState.isDirty) {
      setShowDiscardDialog(true)
      return
    }
    router.push("/dashboard/categories")
  }

  return <>
  <AlertDialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}><AlertDialogPortal><AlertDialogBackdrop/><AlertDialogContent><AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle><AlertDialogDescription>Your category edits will be lost.</AlertDialogDescription><div className="mt-6 flex justify-end gap-2"><Button variant="outline" onClick={() => setShowDiscardDialog(false)}>Keep editing</Button><Button variant="destructive" onClick={() => router.push("/dashboard/categories")}>Discard changes</Button></div></AlertDialogContent></AlertDialogPortal></AlertDialog>
  <div className="min-h-[calc(100vh-3rem)] bg-white text-[#20212a]">
    <header className="sticky top-12 z-30 flex min-h-[70px] flex-wrap items-center justify-between gap-3 border-b bg-white px-5 py-3 lg:px-7">
      <div className="flex min-w-0 items-center gap-3 text-sm">
        <Link href="/dashboard/categories" className="flex items-center gap-1.5 text-muted-foreground"><ArrowLeft size={16}/>Categories</Link>
        <span className="text-slate-300">/</span><h1 className="truncate text-base font-semibold">{category ? "Edit category" : "New category"}</h1>
        {category && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${published ? "bg-green-100 text-green-800" : "bg-slate-100 text-slate-700"}`}>{published ? "Published" : "Draft"}</span>}
        <span className="hidden items-center gap-1.5 text-xs text-slate-600 sm:flex"><Cloud size={14}/>{form.formState.isDirty ? "Unsaved changes" : "All changes saved"}</span>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border border-[#c9cbe0] bg-[#f4f2ff] p-1 text-xs"><span className={`rounded px-2.5 py-1.5 ${category ? "bg-white font-semibold text-blue-700 shadow-sm" : "text-slate-600"}`}>Edit mode</span><Link href="/dashboard/categories/new" className={`rounded px-2.5 py-1.5 ${!category ? "bg-white font-semibold text-blue-700 shadow-sm" : "text-slate-600"}`}>New category</Link></div>
        <Button type="button" variant="outline" onClick={discard}>Discard</Button>
        <Button type="submit" form="category-form" disabled={isPending}>{isPending ? "Saving…" : "Save category"}</Button>
      </div>
    </header>

    <form id="category-form" onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_393px] lg:p-6">
      <main className="min-w-0 space-y-6">
        <section className="rounded-xl border border-[#c9cbe0] p-6">
          <h2 className="font-semibold">Category details</h2><p className="mt-1 text-xs text-slate-600">Define the public archive name, URL path, and editorial summary.</p>
          <div className="mt-5 space-y-4">
            <Controller control={form.control} name="name" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="category-name" className="text-xs">Category name</FieldLabel><Input {...field} id="category-name" aria-invalid={fieldState.invalid} onChange={(event) => { field.onChange(event); if (!slugEdited) form.setValue("slug", slugify(event.target.value), { shouldValidate: true, shouldDirty: true }) }} className="h-10 border-[#c9cbe0]" placeholder="e.g. Security & Zero Trust"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
            <Controller control={form.control} name="slug" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="category-slug" className="text-xs">URL slug</FieldLabel><div className="flex overflow-hidden rounded-lg border border-[#c9cbe0]"><span className="flex shrink-0 items-center border-r bg-[#faf9ff] px-3 font-mono text-xs text-slate-600">/blog/category/</span><Input {...field} id="category-slug" aria-invalid={fieldState.invalid} onChange={(event) => { setSlugEdited(true); field.onChange(event) }} className="h-9 rounded-none border-0 font-mono text-xs text-blue-700 shadow-none focus-visible:ring-0" placeholder="category-slug"/></div><p className="text-xs text-slate-600">Lowercase letters, numbers, and hyphens only.</p>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
            <Controller control={form.control} name="parentId" render={({ field }) => <Field><FieldLabel htmlFor="category-parent" className="text-xs">Parent category</FieldLabel><select {...field} id="category-parent" className="h-10 w-full rounded-lg border border-[#c9cbe0] bg-white px-3 text-sm"><option value="">None (Top-level category)</option>{categories.filter((item) => item.id !== category?.id).map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select></Field>} />
            <Controller control={form.control} name="description" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><div className="flex items-center justify-between"><FieldLabel htmlFor="category-description" className="text-xs">Archive description</FieldLabel><span className="font-mono text-xs text-slate-600">{description.length} / 240</span></div><textarea {...field} id="category-description" rows={3} maxLength={240} aria-invalid={fieldState.invalid} className="w-full rounded-lg border border-[#c9cbe0] bg-transparent px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder="Summarize the articles readers will find in this category."/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
          </div>
        </section>

        <section className="rounded-xl border border-[#c9cbe0] p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Archive visibility &amp; layout</h2><span className="font-mono text-xs text-slate-600">{category ? `${category._count?.posts ?? 0} linked posts` : "0 linked posts"}</span></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Controller control={form.control} name="visibility" render={({ field }) => <Field><FieldLabel htmlFor="category-visibility" className="text-xs">Visibility</FieldLabel><select {...field} id="category-visibility" className="h-10 rounded-lg border border-[#c9cbe0] bg-white px-3 text-sm"><option value="PUBLIC">Public (listed in navigation)</option><option value="HIDDEN">Hidden (direct link only)</option></select></Field>} />
            <Controller control={form.control} name="layout" render={({ field }) => <Field><FieldLabel htmlFor="category-layout" className="text-xs">Archive layout</FieldLabel><select {...field} id="category-layout" className="h-10 rounded-lg border border-[#c9cbe0] bg-white px-3 text-sm"><option value="GRID_3">3-column editorial grid</option><option value="GRID_2">2-column editorial grid</option><option value="LIST">Compact list</option></select></Field>} />
          </div>
          <Controller control={form.control} name="published" render={({ field }) => <label className="mt-5 flex cursor-pointer items-center gap-3 border-t border-[#e7e7f0] pt-4 text-sm"><input type="checkbox" checked={field.value} onChange={field.onChange} className="size-4 accent-blue-700"/><span><span className="block font-medium">Publish this category</span><span className="text-xs text-slate-600">Published categories can appear in navigation and search.</span></span></label>} />
        </section>
        {errorMessage && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</p>}
      </main>

      <aside className="space-y-6">
        <section className="rounded-xl border border-[#c9cbe0] p-6"><div className="flex items-center justify-between"><div><h2 className="font-semibold">Archive SEO health</h2><p className="mt-1 text-xs text-slate-600">Category page search readiness</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${score >= 75 ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{score} / 100</span></div><ul className="mt-4 space-y-2.5 border-t border-[#c9cbe0] pt-3 text-xs">{checks.map((check) => <li key={check.label} className={`flex gap-2 ${check.passed ? "" : "text-slate-600"}`}>{check.passed ? <Check className="size-4 shrink-0 text-green-700"/> : <TriangleAlert className="size-4 shrink-0 text-amber-700"/>}{check.label}</li>)}</ul></section>
        <section className="rounded-xl border border-[#c9cbe0] p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Search preview</h2><span className="text-xs text-slate-600">Google SERP</span></div><div className="mt-4 rounded-lg border border-[#c9cbe0] bg-[#faf9ff] p-4"><p className="text-[11px] text-slate-600">🔵 aran.network › blog › category › {slug || "category-slug"}</p><p className="mt-2 text-base font-semibold leading-snug text-blue-700">{previewTitle || "Category title"}</p><p className="mt-1.5 text-xs leading-relaxed text-slate-600">{previewDescription || "Add an archive description to preview this category in search results."}</p></div>
          <div className="mt-4 space-y-3">
            <Controller control={form.control} name="metaTitle" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><div className="flex justify-between"><FieldLabel htmlFor="category-meta-title" className="text-xs">SEO meta title</FieldLabel><span className={`font-mono text-xs ${metaTitle.length > 60 ? "text-destructive" : "text-green-700"}`}>{metaTitle.length} / 60</span></div><Input {...field} id="category-meta-title" aria-invalid={fieldState.invalid} className="mt-1 h-10 border-[#c9cbe0]" placeholder="Category title for search"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
            <Controller control={form.control} name="metaDescription" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><div className="flex justify-between"><FieldLabel htmlFor="category-meta-description" className="text-xs">Meta description</FieldLabel><span className={`font-mono text-xs ${metaDescription.length > 160 ? "text-destructive" : "text-green-700"}`}>{metaDescription.length} / 160</span></div><textarea {...field} id="category-meta-description" rows={3} maxLength={160} aria-invalid={fieldState.invalid} className="mt-1 w-full rounded-lg border border-[#c9cbe0] px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" placeholder="Describe the category archive for search results."/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
            <Controller control={form.control} name="robots" render={({ field }) => <Field className="border-t border-[#c9cbe0] pt-3"><FieldLabel htmlFor="category-robots" className="text-xs">Robots meta</FieldLabel><select {...field} id="category-robots" className="h-8 w-full rounded-lg border border-[#c9cbe0] bg-white px-2 text-xs"><option value="index, follow">index, follow</option><option value="noindex, follow">noindex, follow</option><option value="index, nofollow">index, nofollow</option></select></Field>} />
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-slate-600"><Eye className="size-3.5"/>{visibility === "PUBLIC" && published ? "Public archive" : "Hidden from public navigation"}</p>
        </section>
      </aside>
    </form>
  </div>
  </>
}
