import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpenText, CalendarDays, Clock3 } from "lucide-react";
import { getBlogContentText, parseBlogContent } from "@/lib/blog-content";
import { truncateDescription } from "@/lib/seo";

export type BlogPostCardData = {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featuredImage: string | null;
  imageAltText: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
};

export type BlogCategoryLink = {
  name: string;
  slug: string;
  published: boolean;
  visibility: string;
};

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

export default function BlogPostCard({
  post,
  category,
  featured = false,
  eager = false,
  layout = "grid",
}: {
  post: BlogPostCardData;
  category?: BlogCategoryLink | null;
  featured?: boolean;
  eager?: boolean;
  layout?: "grid" | "list";
}) {
  const document = parseBlogContent(post.content);
  const contentText = document ? getBlogContentText(document) : "";
  const summary = truncateDescription(
    post.excerpt?.trim() || contentText,
    featured ? 190 : 150,
  );
  const wordCount = (contentText || summary).split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
  const imageSrc = post.featuredImage?.trim();
  const visibleCategory =
    category?.published && category.visibility === "PUBLIC" ? category : null;

  const articleLayout = featured
    ? "md:col-span-2 md:grid md:grid-cols-2"
    : layout === "list"
      ? "md:grid md:grid-cols-[minmax(12rem,16rem)_minmax(0,1fr)]"
      : "";
  const imageLayout = featured
    ? "md:aspect-auto md:min-h-80"
    : layout === "list"
      ? "md:aspect-auto md:min-h-48"
      : "";

  return (
    <article
      className={`group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${articleLayout}`}
    >
      <Link
        href={`/blog/${post.slug}`}
        aria-label={`Read ${post.title}`}
        className={`relative block aspect-[16/9] overflow-hidden bg-secondary ${imageLayout}`}
      >
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={post.imageAltText?.trim() || post.title}
            fill
            sizes={
              layout === "list"
                ? "(max-width: 768px) 100vw, 16rem"
                : "(max-width: 768px) 100vw, 50vw"
            }
            unoptimized
            loading={featured || eager ? "eager" : "lazy"}
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-full items-center justify-center bg-gradient-to-br from-primary/10 via-secondary to-accent/10 text-primary"
          >
            <BookOpenText className="size-12 opacity-70" />
          </span>
        )}
      </Link>

      <div className={`flex flex-col p-6 ${featured ? "justify-center sm:p-8 lg:p-10" : ""}`}>
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
          {visibleCategory && (
            <Link
              href={`/blog/category/${visibleCategory.slug}`}
              className="rounded-full bg-secondary px-3 py-1 font-medium text-primary transition-colors hover:bg-primary hover:text-white"
            >
              {visibleCategory.name}
            </Link>
          )}
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-4" />
            <time dateTime={(post.publishedAt ?? post.updatedAt).toISOString()}>
              {formatDate(post.publishedAt ?? post.updatedAt)}
            </time>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 aria-hidden="true" className="size-4" />
            {readingMinutes} min read
          </span>
        </div>

        <h2
          className={`font-bold leading-tight text-dark transition-colors group-hover:text-primary ${
            featured ? "text-2xl sm:text-3xl" : "text-xl"
          }`}
        >
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </h2>

        {summary && (
          <p className="mt-3 leading-relaxed text-slate-600">{summary}</p>
        )}

        <Link
          href={`/blog/${post.slug}`}
          className="mt-6 inline-flex w-fit items-center gap-2 font-semibold text-primary transition-colors hover:text-dark"
        >
          Read article
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </article>
  );
}
