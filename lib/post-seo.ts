import { SITE_URL } from "@/lib/seo"

export function isInternalLink(href?: string) {
  if (!href) return false
  if (href.startsWith("/") && !href.startsWith("//")) return true
  try {
    return new URL(href).origin === new URL(SITE_URL).origin
  } catch {
    return false
  }
}

export function getPostSeoScore(post: {
  title: string
  slug: string
  content: string
  focusKeyword: string | null
  metaDescription: string | null
}) {
  const keyword = post.focusKeyword?.trim().toLocaleLowerCase() ?? ""
  let document: unknown
  try {
    document = JSON.parse(post.content)
  } catch {
    document = post.content
  }
  const text = (node: unknown): string => {
    if (typeof node === "string") return node
    if (!node || typeof node !== "object") return ""
    const value = node as { text?: string; content?: unknown[] }
    return [value.text ?? "", ...(value.content ?? []).map(text)].join(" ")
  }
  const firstParagraphText = (node: unknown): string => {
    if (!node || typeof node !== "object") return ""
    const value = node as { type?: string; content?: unknown[] }
    if (value.type === "paragraph") return text(value)
    for (const child of value.content ?? []) {
      const paragraph = firstParagraphText(child)
      if (paragraph) return paragraph
    }
    return ""
  }
  const hasInternalLink = (node: unknown): boolean => {
    if (!node || typeof node !== "object") return false
    const value = node as { type?: string; marks?: Array<{ type?: string; attrs?: { href?: string } }>; content?: unknown[] }
    if (value.marks?.some((mark) => mark.type === "link" && isInternalLink(mark.attrs?.href))) return true
    return (value.content ?? []).some(hasInternalLink)
  }

  const body = text(document)
  const paragraph = firstParagraphText(document).toLocaleLowerCase()
  const checks = [
    Boolean(keyword && post.title.toLocaleLowerCase().includes(keyword) && post.slug.toLocaleLowerCase().includes(keyword.replace(/\s+/g, "-"))),
    Boolean(keyword && paragraph.includes(keyword)),
    Boolean(post.metaDescription && post.metaDescription.length >= 120 && post.metaDescription.length <= 160),
    hasInternalLink(document),
  ]
  if (!body.trim()) return 0
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}
