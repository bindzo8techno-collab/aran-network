"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import type { JSONContent } from "@tiptap/core"
import { ArrowLeft, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SimpleEditor } from "@/components/tiptap-templates/simple/simple-editor"

type PreviewPost = {
  title?: string
  content?: JSONContent
  excerpt?: string
  authorName?: string
  featuredImage?: string
  imageAltText?: string
}

export default function PostPreviewPage() {
  const router = useRouter()
  const [post, setPost] = useState<PreviewPost | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const value = window.sessionStorage.getItem("aran-network:post-preview")
      if (value) setPost(JSON.parse(value) as PreviewPost)
    } catch {
      setPost(null)
    }
    setLoaded(true)
  }, [])

  return <main className="min-h-[calc(100vh-3rem)] bg-background px-5 py-8 text-foreground lg:px-10">
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 flex items-center justify-between gap-4 border-b pb-5">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground"><Eye className="size-4" />Draft preview</div>
        <Button variant="outline" onClick={() => router.back()}><ArrowLeft data-icon="inline-start" />Back to editor</Button>
      </div>
      {!loaded ? <p role="status" className="text-sm text-muted-foreground">Loading preview…</p> : !post ? <section className="rounded-xl border p-8 text-center"><h1 className="text-lg font-semibold">Preview unavailable</h1><p className="mt-2 text-sm text-muted-foreground">Return to the editor and select Preview to load the current post.</p><Button className="mt-5" onClick={() => router.push("/dashboard/posts/new")}>Open post editor</Button></section> : <article className="mx-auto max-w-3xl">
        <p className="mb-4 text-sm font-medium text-primary">Aran Network · Blog</p>
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">{post.title || "Untitled post"}</h1>
        {post.excerpt && <p className="mt-5 text-lg leading-8 text-muted-foreground">{post.excerpt}</p>}
        <p className="mt-5 text-sm text-muted-foreground">By {post.authorName || "Aran Network"}</p>
        {post.featuredImage && <Image src={post.featuredImage} alt={post.imageAltText || ""} width={1200} height={675} unoptimized className="mt-8 max-h-[32rem] w-full rounded-xl object-cover" />}
        <div className="prose prose-neutral mt-10 max-w-none text-base leading-8 [&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:pl-5 [&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-3 [&_h3]:mt-8 [&_h3]:text-xl [&_li]:my-1 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-5 [&_ul]:my-5 [&_ul]:list-disc [&_ul]:pl-6">
          {post.content?.type === "doc" ? (
            <SimpleEditor value={post.content} editable={false} className="post-preview-editor" />
          ) : (
            <p>No post content yet.</p>
          )}
        </div>
      </article>}
    </div>
  </main>
}
