"use client"

import { useEffect, useState, type ReactNode } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { ArrowLeft, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"

type PreviewNode = {
  type?: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: Array<{ type?: string; attrs?: Record<string, unknown> }>
  content?: PreviewNode[]
}

type PreviewPost = {
  title?: string
  content?: PreviewNode
  excerpt?: string
  authorName?: string
  featuredImage?: string
  imageAltText?: string
}

function renderInline(node: PreviewNode, key: string): ReactNode {
  if (node.type === "hardBreak") return <br key={key} />
  if (node.type !== "text") return renderNode(node, key)

  let content: ReactNode = node.text ?? ""
  for (const [index, mark] of (node.marks ?? []).entries()) {
    const markKey = `${key}-${mark.type}-${index}`
    if (mark.type === "bold") content = <strong key={markKey}>{content}</strong>
    if (mark.type === "italic") content = <em key={markKey}>{content}</em>
    if (mark.type === "strike") content = <s key={markKey}>{content}</s>
    if (mark.type === "code") content = <code key={markKey} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">{content}</code>
    if (mark.type === "underline") content = <u key={markKey}>{content}</u>
    if (mark.type === "highlight") content = <mark key={markKey}>{content}</mark>
    if (mark.type === "link") {
      const href = typeof mark.attrs?.href === "string" ? mark.attrs.href : "#"
      content = <a key={markKey} href={href} className="text-primary underline underline-offset-4" target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noreferrer" : undefined}>{content}</a>
    }
  }
  return <span key={key}>{content}</span>
}

function renderNode(node: PreviewNode, key: string): ReactNode {
  const children = (node.content ?? []).map((child, index) => renderInline(child, `${key}-${index}`))
  switch (node.type) {
    case "doc": return <>{children}</>
    case "paragraph": return <p key={key}>{children}</p>
    case "heading": {
      const level = Number(node.attrs?.level ?? 2)
      if (level === 1) return <h1 key={key}>{children}</h1>
      if (level === 3) return <h3 key={key}>{children}</h3>
      if (level === 4) return <h4 key={key}>{children}</h4>
      if (level === 5) return <h5 key={key}>{children}</h5>
      if (level === 6) return <h6 key={key}>{children}</h6>
      return <h2 key={key}>{children}</h2>
    }
    case "bulletList": return <ul key={key}>{children}</ul>
    case "orderedList": return <ol key={key}>{children}</ol>
    case "taskList": return <ul key={key} className="list-none">{children}</ul>
    case "taskItem": return <li key={key}>{children}</li>
    case "listItem": return <li key={key}>{children}</li>
    case "blockquote": return <blockquote key={key}>{children}</blockquote>
    case "codeBlock": return <pre key={key}><code>{children}</code></pre>
    case "horizontalRule": return <hr key={key} />
    case "image": {
      const src = typeof node.attrs?.src === "string" ? node.attrs.src : ""
      if (!src) return null
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : ""
      return <Image key={key} src={src} alt={alt} width={1200} height={675} unoptimized className="my-8 h-auto w-full rounded-xl" />
    }
    default: return <>{children}</>
  }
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
        <div className="prose prose-neutral mt-10 max-w-none text-base leading-8 [&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:pl-5 [&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-3 [&_h3]:mt-8 [&_h3]:text-xl [&_li]:my-1 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-5 [&_ul]:my-5 [&_ul]:list-disc [&_ul]:pl-6">{post.content ? renderNode(post.content, "post-content") : <p>No post content yet.</p>}</div>
      </article>}
    </div>
  </main>
}
