"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { ArrowLeft, Check, Cloud, Eye, Link2, Trash2, TriangleAlert } from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { SimpleEditor } from "@/components/tiptap-templates/simple/simple-editor"
import { isInternalLink } from "@/lib/post-seo"
import { savePost, type PostInput } from "../actions"

const postSchema = z.object({
  title: z.string().trim().min(5, "Enter a headline with at least 5 characters."),
  slug: z.string().trim().min(3, "Enter a URL slug.").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens."),
  content: z.any(),
  excerpt: z.string().max(300),
  authorName: z.string().max(100),
  categoryId: z.string(),
  featuredImage: z.string().max(2048),
  imageAltText: z.string().max(180),
  focusKeyword: z.string().max(100),
  metaTitle: z.string().max(60, "Keep the SEO title within 60 characters."),
  metaDescription: z.string().max(160, "Keep the description within 160 characters."),
  canonicalUrl: z.string().max(2048),
  robots: z.enum(["index, follow", "noindex, follow", "index, nofollow"]),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
})

type PostValues = z.infer<typeof postSchema>
const DRAFT_STORAGE_KEY = "aran-network:post-draft:new"
const DEFAULT_AUTHOR_NAME = "Aran Network"
const EMPTY_EDITOR_DOC = { type: "doc", content: [{ type: "paragraph" }] }

function normalizeEditorContent(value: unknown) {
  if (
    value &&
    typeof value === "object" &&
    "type" in value &&
    value.type === "doc" &&
    "content" in value &&
    Array.isArray(value.content)
  ) {
    return value
  }
  return EMPTY_EDITOR_DOC
}

const initialValues: PostValues = {
  title: "",
  slug: "",
  content: { type: "doc", content: [{ type: "paragraph" }] },
  excerpt: "",
  authorName: DEFAULT_AUTHOR_NAME,
  categoryId: "",
  featuredImage: "",
  imageAltText: "",
  focusKeyword: "",
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  robots: "index, follow",
  status: "DRAFT",
}

type CategoryOption = { id: number; name: string }
type ExistingPost = {
  id: number
  title: string
  slug: string
  content: string
  excerpt: string | null
  authorName: string | null
  categoryId: number | null
  featuredImage: string | null
  imageAltText: string | null
  focusKeyword: string | null
  metaTitle: string | null
  metaDescription: string | null
  canonicalUrl: string | null
  noIndex: boolean
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED"
}

function parseEditorContent(value?: string) {
  if (value) {
    try {
      return normalizeEditorContent(JSON.parse(value))
    } catch {
      return normalizeEditorContent(undefined)
    }
  }
  return normalizeEditorContent(undefined)
}

function slugify(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
}

export function PostForm({ post, categories, internalLinks = [] }: { post?: ExistingPost; categories: CategoryOption[]; internalLinks?: Array<{ label: string; href: string }> }) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("SEO")
  const [notice, setNotice] = useState("Draft is stored on this device")
  const [errorMessage, setErrorMessage] = useState("")
  const [uploadError, setUploadError] = useState("")
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [isDeletingImage, setIsDeletingImage] = useState(false)
  const [slugEdited, setSlugEdited] = useState(Boolean(post?.slug))
  const [isSaving, setIsSaving] = useState(false)
  const [draftReady, setDraftReady] = useState(false)
  const form = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: post ? {
      title: post.title,
      slug: post.slug,
      content: parseEditorContent(post.content),
      excerpt: post.excerpt ?? "",
      authorName: post.authorName || DEFAULT_AUTHOR_NAME,
      categoryId: post.categoryId ? String(post.categoryId) : "",
      featuredImage: post.featuredImage ?? "",
      imageAltText: post.imageAltText ?? "",
      focusKeyword: post.focusKeyword ?? "",
      metaTitle: post.metaTitle ?? "",
      metaDescription: post.metaDescription ?? "",
      canonicalUrl: post.canonicalUrl ?? "",
      robots: post.noIndex ? "noindex, follow" : "index, follow",
      status: post.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    } : initialValues,
    mode: "onBlur",
  })
  const title = form.watch("title")
  const slug = form.watch("slug")
  const body = form.watch("content")
  const focusKeyword = form.watch("focusKeyword")
  const metaTitle = form.watch("metaTitle")
  const metaDescription = form.watch("metaDescription")
  const excerpt = form.watch("excerpt")
  const status = form.watch("status")
  const wordCount = useMemo(() => {
    const collectText = (node: unknown): string => {
      if (!node || typeof node !== "object") return ""
      const value = node as { text?: string; content?: unknown[] }
      return [value.text ?? "", ...(value.content ?? []).map(collectText)].join(" ")
    }
    return collectText(body).trim().split(/\s+/).filter(Boolean).length
  }, [body])
  const documentCounts = useMemo(() => {
    const count = (node: unknown, predicate: (value: { type?: string; attrs?: { level?: number } }) => boolean): number => {
      if (!node || typeof node !== "object") return 0
      const value = node as { type?: string; attrs?: { level?: number }; content?: unknown[] }
      return (predicate(value) ? 1 : 0) + (value.content ?? []).reduce<number>((total, child) => total + count(child, predicate), 0)
    }
    return {
      h2: count(body, (node) => node.type === "heading" && node.attrs?.level === 2),
      listItems: count(body, (node) => node.type === "listItem"),
      quotes: count(body, (node) => node.type === "blockquote"),
    }
  }, [body])
  const bodyText = useMemo(() => {
    const collectText = (node: unknown): string => {
      if (!node || typeof node !== "object") return ""
      const value = node as { text?: string; content?: unknown[] }
      return [value.text ?? "", ...(value.content ?? []).map(collectText)].join(" ")
    }
    return collectText(body)
  }, [body])
  const openingText = useMemo(() => {
    const firstParagraph = (body as { content?: Array<{ type?: string; content?: unknown[] }> } | undefined)?.content?.find((node) => node.type === "paragraph")
    if (!firstParagraph) return ""
    const collectText = (node: unknown): string => {
      if (!node || typeof node !== "object") return ""
      const value = node as { text?: string; content?: unknown[] }
      return [value.text ?? "", ...(value.content ?? []).map(collectText)].join(" ")
    }
    return collectText(firstParagraph)
  }, [body])
  const internalLinkCount = useMemo(() => {
    const countLinks = (node: unknown): number => {
      if (!node || typeof node !== "object") return 0
      const value = node as { type?: string; marks?: Array<{ type?: string; attrs?: { href?: string } }>; content?: unknown[] }
      const hasInternalLink = value.type === "text" && Boolean(value.marks?.some((mark) => mark.type === "link" && isInternalLink(mark.attrs?.href)))
      return (hasInternalLink ? 1 : 0) + (value.content ?? []).reduce<number>((sum, child) => sum + countLinks(child), 0)
    }
    return countLinks(body)
  }, [body])
  const normalizedKeyword = focusKeyword.trim().toLocaleLowerCase()
  const titleHasKeyword = Boolean(normalizedKeyword && title.toLocaleLowerCase().includes(normalizedKeyword))
  const slugHasKeyword = Boolean(normalizedKeyword && slug.toLocaleLowerCase().includes(normalizedKeyword.replace(/\s+/g, "-")))
  const openingHasKeyword = Boolean(normalizedKeyword && openingText.toLocaleLowerCase().includes(normalizedKeyword))
  const metaDescriptionOptimal = metaDescription.length >= 120 && metaDescription.length <= 160
  const seoChecks = [
    { label: "Focus keyword appears in H1 title and URL slug", passed: titleHasKeyword && slugHasKeyword },
    { label: "Keyword found in opening paragraph", passed: openingHasKeyword },
    { label: `Meta description length is ${metaDescriptionOptimal ? "optimal" : "outside the recommended 120–160 characters"} (${metaDescription.length} chars)`, passed: metaDescriptionOptimal },
    { label: "Add 1–2 internal links to related Aran Network docs", passed: internalLinkCount >= 1 },
  ]
  const seoScore = Math.round((seoChecks.filter((check) => check.passed).length / seoChecks.length) * 100)
  const keywordDensity = normalizedKeyword
    ? ((bodyText.toLocaleLowerCase().split(normalizedKeyword).length - 1) / Math.max(1, wordCount)) * 100
    : 0

  useEffect(() => {
    if (post) {
      setNotice("Editing saved post")
      return
    }
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PostValues>
        const isPreviousDemoDraft =
          parsed.title === "Zero-Trust Edge Routing: A 2026 Architecture Guide for Distributed Teams" &&
          parsed.slug === "zero-trust-edge-routing-2026-guide"
        if (isPreviousDemoDraft) {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY)
        } else {
          form.reset({ ...initialValues, ...parsed, content: normalizeEditorContent(parsed.content), robots: parsed.robots || "index, follow" })
          setNotice("Draft restored from this device")
        }
      }
    } catch {
      setNotice("Local draft could not be read")
    }
    setDraftReady(true)
  }, [form, post])

  useEffect(() => {
    if (!draftReady || post) return
    let timeout: ReturnType<typeof setTimeout> | undefined
    const subscription = form.watch((values) => {
      setNotice("Saving locally…")
      if (timeout) clearTimeout(timeout)
      timeout = setTimeout(() => {
        try {
          window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(values))
          setNotice("Saved on this device")
        } catch {
          setNotice("Could not save draft locally")
        }
      }, 500)
    })
    return () => {
      subscription.unsubscribe()
      if (timeout) clearTimeout(timeout)
    }
  }, [draftReady, form, post])

  async function submit(values: PostValues, nextStatus: "DRAFT" | "PUBLISHED" | "ARCHIVED") {
    setIsSaving(true)
    setErrorMessage("")
    setNotice("Saving post…")
    try {
      // Send plain JSON so React Flight preserves ProseMirror mark attributes.
      const content = JSON.parse(JSON.stringify(values.content))
      const result = await savePost({ ...values, content, status: nextStatus } as PostInput, post?.id)
      if (!result.ok) {
        setErrorMessage(result.message)
        setNotice("Could not save post")
        return
      }
      if (!post) {
        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY)
        } catch {
          // Database save completed; local draft cleanup is best effort.
        }
      }
      setNotice(nextStatus === "PUBLISHED" ? "Post published" : nextStatus === "ARCHIVED" ? "Post archived" : "Draft saved")
      router.push(`/dashboard/posts/${result.id}/edit`)
      router.refresh()
    } catch {
      setErrorMessage("Could not save the post. Please try again.")
      setNotice("Could not save post")
    } finally {
      setIsSaving(false)
    }
  }

  async function uploadFeaturedImage(file?: File) {
    if (!file) return
    setUploadError("")
    setIsUploadingImage(true)
    try {
      const body = new FormData()
      body.set("file", file)
      const response = await fetch("/api/uploads", { method: "POST", body })
      const result = await response.json() as { url?: string; error?: string }
      if (!response.ok || !result.url) throw new Error(result.error ?? "Image upload failed.")
      form.setValue("featuredImage", result.url, { shouldDirty: true, shouldValidate: true })
      setNotice("Cover image uploaded")
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Image upload failed.")
    } finally {
      setIsUploadingImage(false)
    }
  }

  async function removeFeaturedImage() {
    const imageUrl = form.getValues("featuredImage")
    if (!imageUrl) return
    setUploadError("")
    setIsDeletingImage(true)
    try {
      if (!post) {
        const response = await fetch("/api/uploads", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: imageUrl }),
        })
        const result = await response.json() as { error?: string }
        if (!response.ok) throw new Error(result.error ?? "Could not remove this image.")
      }
      form.setValue("featuredImage", "", { shouldDirty: true, shouldValidate: true })
      setNotice(post ? "Featured image removed. Save the post to delete it from storage." : "Featured image removed")
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Could not remove this image.")
    } finally {
      setIsDeletingImage(false)
    }
  }

  function openPreview() {
    try {
      window.sessionStorage.setItem("aran-network:post-preview", JSON.stringify(form.getValues()))
      router.push("/dashboard/posts/preview")
    } catch {
      setNotice("Could not open preview")
    }
  }

  return <div className="min-h-[calc(100vh-4rem)] bg-[#fff] text-[#20212a]">
    <header className="sticky top-12 z-30 flex min-h-[70px] flex-wrap items-center justify-between gap-3 border-b bg-white px-5 py-3 lg:px-7">
      <div className="flex min-w-0 items-center gap-3 text-sm"><Link href="/dashboard/posts" className="flex items-center gap-1.5 text-muted-foreground"><ArrowLeft size={16}/>Posts</Link><span className="text-slate-300">/</span><h1 className="truncate text-base font-semibold">{post ? "Edit blog post" : "New SEO blog post"}</h1><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status === "PUBLISHED" ? "bg-green-100 text-green-800" : status === "ARCHIVED" ? "bg-slate-100 text-slate-700" : "bg-violet-100 text-violet-800"}`}>{status === "PUBLISHED" ? "Published" : status === "ARCHIVED" ? "Archived" : "Draft"}</span><span className="hidden items-center gap-1.5 text-xs text-slate-600 sm:flex"><Cloud size={14}/>{notice}</span></div>
      <div className="flex items-center gap-2"><Button type="button" variant="outline" className="h-9" onClick={openPreview}><Eye/>Preview</Button><Button type="button" variant="outline" className="h-9" disabled={isSaving} onClick={() => void submit(form.getValues(), "DRAFT")}>{isSaving ? "Saving…" : "Save draft"}</Button><Button type="button" className="h-9" disabled={isSaving} onClick={form.handleSubmit((v) => void submit(v, "PUBLISHED"))}>{isSaving ? "Saving…" : status === "PUBLISHED" ? "Update post" : "Publish post"}</Button></div>
    </header>
    <form onSubmit={form.handleSubmit((v) => void submit(v, "PUBLISHED"))} className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_309px] lg:p-6">
      <main className="min-w-0 space-y-6">
        {errorMessage && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</p>}
        <section className="rounded-xl border border-[#c9cbe0] bg-white px-6 py-5">
          <Controller control={form.control} name="title" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="post-title" className="text-xs text-slate-600">Article headline (H1)</FieldLabel><Input {...field} id="post-title" aria-invalid={fieldState.invalid} onChange={(event) => { field.onChange(event); if (!slugEdited) form.setValue("slug", slugify(event.target.value), { shouldValidate: true, shouldDirty: true }) }} className="h-auto border-0 px-0 py-1 text-[23px] font-bold leading-tight tracking-tight shadow-none focus-visible:ring-0" placeholder="Write a clear, specific headline"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
          <div className="mt-3 flex items-center gap-2 border-t border-[#c9cbe0] pt-2"><Link2 size={15} className="shrink-0 text-slate-600"/><span className="shrink-0 font-mono text-xs text-slate-600">https://aran.network/blog/</span><Controller control={form.control} name="slug" render={({ field, fieldState }) => <Field className="min-w-0 flex-1" data-invalid={fieldState.invalid}><Input {...field} aria-label="Post URL slug" aria-invalid={fieldState.invalid} onChange={(event) => { setSlugEdited(true); field.onChange(event) }} className="h-7 border-[#c9cbe0] bg-[#f4f2ff] font-mono text-xs text-blue-700" placeholder="post-url-slug"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} /></div>
        </section>
        <section className="overflow-hidden rounded-xl border border-[#c9cbe0] bg-white">
          <Controller control={form.control} name="content" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid} className="gap-0"><SimpleEditor value={field.value} onChange={field.onChange} internalLinks={internalLinks} className="post-editor-shell"/><FieldDescription className="sr-only">Write and format the body of your post.</FieldDescription>{fieldState.error && <p className="border-t px-5 py-2 text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
          <div className="flex justify-between border-t border-[#c9cbe0] bg-[#faf9ff] px-5 py-2.5 text-[11px] text-slate-600"><span>Select text to format · Cmd+B bold · Cmd+I italic</span><span>{wordCount} words · {documentCounts.h2} H2 headings · {documentCounts.listItems} list items · {documentCounts.quotes} quotes</span></div>
        </section>
      </main>
      <aside className="space-y-5">
        <div className="grid grid-cols-3 rounded-lg border border-[#c9cbe0] bg-[#f4f2ff] p-1">{["SEO", "Social", "Settings"].map((tab) => <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`rounded px-2 py-1.5 text-xs font-semibold ${activeTab === tab ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}>{tab}</button>)}</div>
        {activeTab === "Social" && <section className="rounded-xl border border-[#c9cbe0] p-6"><h2 className="font-semibold">Featured image</h2><p className="mt-1 text-xs text-slate-600">Upload a cover image (PNG, JPEG, WebP, AVIF, GIF · max 10 MB).</p><input type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" disabled={isUploadingImage || isDeletingImage} onChange={(event) => { void uploadFeaturedImage(event.target.files?.[0]); event.currentTarget.value = "" }} className="mt-4 block w-full text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#f4f2ff] file:px-3 file:py-2 file:font-semibold file:text-blue-700 hover:file:bg-violet-100"/>{isUploadingImage && <p role="status" className="mt-2 text-xs text-slate-600">Uploading image…</p>}{isDeletingImage && <p role="status" className="mt-2 text-xs text-slate-600">Deleting image…</p>}{uploadError && <p role="alert" className="mt-2 text-xs text-destructive">{uploadError}</p>}{form.watch("featuredImage") && <div className="relative mt-4 overflow-hidden rounded-lg border border-[#c9cbe0]"><Image src={form.watch("featuredImage")} alt={form.watch("imageAltText") || "Featured image preview"} width={640} height={360} unoptimized className="max-h-44 w-full object-cover"/><Button type="button" size="sm" disabled={isDeletingImage || isUploadingImage} onClick={() => void removeFeaturedImage()} className="absolute bg-primary text-primary-foreground right-2 top-2"><Trash2/></Button></div>}</section>}
        {activeTab === "SEO" ? <><section className="rounded-xl border border-[#c9cbe0] p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">SEO Score</h2><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${seoScore >= 75 ? "bg-green-100 text-green-800" : seoScore >= 50 ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-800"}`}>{seoScore} / 100</span></div><p className="mt-1 text-xs text-slate-600">Real-time content analysis</p><div className="mt-5 flex justify-between text-xs"><b>Focus keyword</b><span className="font-mono text-green-700">Density {keywordDensity.toFixed(1)}%</span></div><Controller control={form.control} name="focusKeyword" render={({ field, fieldState }) => <Field className="mt-1.5" data-invalid={fieldState.invalid}><Input {...field} aria-label="Focus keyword" aria-invalid={fieldState.invalid} className="h-10 border-[#c9cbe0]"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
          <ul className="mt-4 space-y-2.5 border-t border-[#c9cbe0] pt-3 text-xs leading-relaxed">{seoChecks.map((check) => <li key={check.label} className={`flex gap-2 ${check.passed ? "" : "text-slate-600"}`}>{check.passed ? <Check className="size-4 shrink-0 text-green-700"/> : <TriangleAlert className="size-4 shrink-0 text-amber-700"/>}{check.label}</li>)}</ul></section>
          <section className="rounded-xl border border-[#c9cbe0] p-6"><div className="flex items-center justify-between"><h2 className="font-semibold">Search preview</h2><span className="text-xs text-slate-600">Google SERP</span></div><div className="mt-4 rounded-lg border border-[#c9cbe0] bg-[#faf9ff] p-4"><p className="text-[11px] text-slate-600">🔵 aran.network › blog › {slug || "post-slug"}</p><p className="mt-2 text-base font-semibold leading-snug text-blue-700">{metaTitle || title}</p><p className="mt-1.5 text-xs leading-relaxed text-slate-600">{metaDescription}</p></div>
            <div className="mt-4 space-y-3"><Controller control={form.control} name="metaTitle" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><div className="flex justify-between"><FieldLabel htmlFor="meta-title" className="text-xs">SEO meta title</FieldLabel><span className={`font-mono text-xs ${metaTitle.length > 60 ? "text-destructive" : "text-green-700"}`}>{metaTitle.length} / 60</span></div><Input {...field} id="meta-title" aria-invalid={fieldState.invalid} className="mt-1 h-10 border-[#c9cbe0]"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
              <Controller control={form.control} name="metaDescription" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><div className="flex justify-between"><FieldLabel htmlFor="meta-description" className="text-xs">Meta description</FieldLabel><span className={`font-mono text-xs ${metaDescription.length > 160 ? "text-destructive" : "text-green-700"}`}>{metaDescription.length} / 160</span></div><textarea {...field} id="meta-description" aria-invalid={fieldState.invalid} rows={3} className="mt-1 w-full resize-y rounded-lg border border-[#c9cbe0] bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} />
            </div>
          </section></> : activeTab === "Social" ? <section className="rounded-xl border border-[#c9cbe0] p-6"><h2 className="font-semibold">Social sharing</h2><p className="mt-1 text-xs text-slate-600">Choose the image and summary used when this post is shared.</p><div className="mt-4 space-y-4"><Controller control={form.control} name="featuredImage" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="post-image" className="text-xs">Cover image URL</FieldLabel><Input {...field} id="post-image" type="url" aria-invalid={fieldState.invalid} placeholder="https://…" className="h-10 border-[#c9cbe0]"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} /><Controller control={form.control} name="imageAltText" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="post-image-alt" className="text-xs">Image alt text</FieldLabel><Input {...field} id="post-image-alt" aria-invalid={fieldState.invalid} placeholder="Describe the cover image" className="h-10 border-[#c9cbe0]"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} /><Controller control={form.control} name="excerpt" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><div className="flex justify-between"><FieldLabel htmlFor="post-excerpt" className="text-xs">Social excerpt</FieldLabel><span className="font-mono text-xs text-slate-500">{excerpt.length} / 300</span></div><textarea {...field} id="post-excerpt" rows={4} maxLength={300} aria-invalid={fieldState.invalid} placeholder="A short summary for social sharing and post cards." className="w-full rounded-lg border border-[#c9cbe0] px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} /></div></section> : <section className="rounded-xl border border-[#c9cbe0] p-6"><h2 className="font-semibold">Post settings</h2><p className="mt-1 text-xs text-slate-600">Set the post category, attribution, and publication status.</p><div className="mt-4 space-y-4"><Controller control={form.control} name="categoryId" render={({ field }) => <Field><FieldLabel htmlFor="post-category" className="text-xs">Category</FieldLabel><select {...field} id="post-category" className="h-10 w-full rounded-lg border border-[#c9cbe0] bg-white px-3 text-sm"><option value="">No category</option>{categories.map((category) => <option key={category.id} value={String(category.id)}>{category.name}</option>)}</select></Field>} /><Controller control={form.control} name="authorName" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="post-author" className="text-xs">Author</FieldLabel><Input {...field} id="post-author" aria-invalid={fieldState.invalid} placeholder="Author name" className="h-10 border-[#c9cbe0]"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} /><Controller control={form.control} name="status" render={({ field }) => <Field><FieldLabel htmlFor="post-status" className="text-xs">Status</FieldLabel><select {...field} id="post-status" className="h-10 w-full rounded-lg border border-[#c9cbe0] bg-white px-3 text-sm"><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select></Field>} /><Controller control={form.control} name="canonicalUrl" render={({ field, fieldState }) => <Field data-invalid={fieldState.invalid}><FieldLabel htmlFor="post-canonical" className="text-xs">Canonical URL</FieldLabel><Input {...field} id="post-canonical" type="url" aria-invalid={fieldState.invalid} placeholder="Optional canonical URL" className="h-10 border-[#c9cbe0]"/>{fieldState.error && <p className="text-xs text-destructive">{fieldState.error.message}</p>}</Field>} /></div></section>}
      </aside>
    </form>
  </div>
}
