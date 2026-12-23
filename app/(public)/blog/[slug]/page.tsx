import { cache } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import Breadcrumb from "@/components/Breadcrumb";
import BlogShareButtons from "@/components/blog/BlogShareButtons";
import JsonLd from "@/components/JsonLd";
import { SimpleEditor } from "@/components/tiptap-templates/simple/simple-editor";
import { prisma } from "@/lib/prisma";
import {
  createPageMetadata,
  SITE_NAME,
  SITE_URL,
  truncateDescription,
} from "@/lib/seo";
import {
  getBlogContentText,
  getFirstBlogParagraph,
  parseBlogContent,
} from "@/lib/blog-content";
export const dynamic = "force-dynamic";

const getPublishedPost = cache((slug: string) =>
  prisma.post.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      featuredImage: true,
      imageAltText: true,
      metaTitle: true,
      metaDescription: true,
      canonicalUrl: true,
      noIndex: true,
      publishedAt: true,
      updatedAt: true,
      authorName: true,
      category: {
        select: {
          name: true,
          slug: true,
          published: true,
          visibility: true,
        },
      },
    },
  }),
);

type PostRouteProps = {
  params: Promise<{ slug: string }>;
};

function getPostDescription(post: {
  title: string;
  content: string;
  excerpt: string | null;
  metaDescription: string | null;
}) {
  const document = parseBlogContent(post.content);
  const description =
    post.metaDescription?.trim() ||
    (document ? getFirstBlogParagraph(document) : "") ||
    post.excerpt?.trim() ||
    `Read ${post.title} on the Aran Network blog.`;

  return truncateDescription(description);
}

function getCanonicalUrl(post: {
  canonicalUrl: string | null;
  slug: string;
}) {
  return post.canonicalUrl?.trim() || `/blog/${post.slug}`;
}

export async function generateMetadata({
  params,
}: PostRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);

  if (!post) {
    notFound();
  }

  const title = post.metaTitle?.trim() || post.title;
  const description = getPostDescription(post);
  const canonicalUrl = new URL(getCanonicalUrl(post), SITE_URL).toString();
  const image = post.featuredImage?.trim();
  const baseMetadata = createPageMetadata({
    title,
    description,
    path: canonicalUrl,
    ...(image ? { image } : {}),
  });

  return {
    ...baseMetadata,
    title,
    robots: {
      index: !post.noIndex,
      follow: true,
    },
    openGraph: {
      ...baseMetadata.openGraph,
      type: "article",
      title,
      description,
      url: canonicalUrl,
      authors: [post.authorName?.trim() || SITE_NAME],
      ...(post.publishedAt
        ? { publishedTime: post.publishedAt.toISOString() }
        : {}),
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      ...baseMetadata.twitter,
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: PostRouteProps) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);

  if (!post) {
    notFound();
  }

  const content = parseBlogContent(post.content);
  const description = getPostDescription(post);
  const image = post.featuredImage?.trim();
  const category =
    post.category?.published && post.category.visibility === "PUBLIC"
      ? post.category
      : null;
  const publishedAt = post.publishedAt ?? post.updatedAt;
  const canonicalUrl = new URL(getCanonicalUrl(post), SITE_URL).toString();
  const imageUrl = image ? new URL(image, SITE_URL).toString() : undefined;
  const contentText = content ? getBlogContentText(content) : "";
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description,
    url: canonicalUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: post.authorName?.trim() || SITE_NAME,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/ARAN_NETWORK_logo.png`,
      },
    },
    ...(imageUrl ? { image: [imageUrl] } : {}),
    ...(category ? { articleSection: category.name } : {}),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <Breadcrumb
        items={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          ...(category
            ? [
                {
                  name: category.name,
                  path: `/blog/category/${category.slug}`,
                },
              ]
            : []),
          { name: post.title },
        ]}
      />

      <article className="container mx-auto px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <header>
            {category && (
              <Link
                href={`/blog/category/${category.slug}`}
                className="mb-5 inline-flex rounded-full bg-secondary px-3 py-1 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
              >
                {category.name}
              </Link>
            )}
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-dark sm:text-5xl">
              {post.title}
            </h1>
            {post.metaDescription?.trim() && (
              <p className="mt-5 text-lg leading-8 text-slate-600">
                {post.metaDescription}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
              <span>By {post.authorName?.trim() || SITE_NAME}</span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays aria-hidden="true" className="size-4" />
                <time dateTime={publishedAt.toISOString()}>
                  {new Intl.DateTimeFormat("en", {
                    dateStyle: "long",
                    timeZone: "UTC",
                  }).format(publishedAt)}
                </time>
              </span>
            </div>
          </header>

          {image && (
            <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100">
              <Image
                src={image}
                alt={post.imageAltText?.trim() || post.title}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                unoptimized
                loading="eager"
                className="object-cover"
              />
            </div>
          )}

          <div className="prose prose-neutral mt-10 max-w-none text-base leading-8 [&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:pl-5 [&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_h3]:mb-3 [&_h3]:mt-8 [&_h3]:text-xl [&_li]:my-1 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-5 [&_ul]:my-5 [&_ul]:list-disc [&_ul]:pl-6">
            {content && contentText ? (
              <SimpleEditor
                value={content}
                editable={false}
                className="post-preview-editor"
              />
            ) : (
              <p role="alert" className="text-slate-600">
                This article’s saved content could not be displayed.
              </p>
            )}
          </div>
          <BlogShareButtons title={post.title} url={canonicalUrl} />
        </div>
      </article>
    </>
  );
}
