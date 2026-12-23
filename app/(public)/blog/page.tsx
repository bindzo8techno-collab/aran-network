import Link from "next/link";
import { BookOpenText } from "lucide-react";
import Breadcrumb from "@/components/Breadcrumb";
import BlogPostCard from "@/components/blog/BlogPostCard";
import JsonLd from "@/components/JsonLd";
import { prisma } from "@/lib/prisma";
import { createPageMetadata, SITE_URL } from "@/lib/seo";

const BLOG_DESCRIPTION =
  "Practical security, smart home and networking advice for homes and businesses in Trichy.";
export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: "Security & Smart Living Blog",
  description: BLOG_DESCRIPTION,
  path: "/blog",
});

function getPublishedPosts() {
  return prisma.post.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      content: true,
      featuredImage: true,
      imageAltText: true,
      publishedAt: true,
      updatedAt: true,
      category: {
        select: {
          name: true,
          slug: true,
          published: true,
          visibility: true,
        },
      },
    },
  });
}

function getPublicCategories() {
  return prisma.category.findMany({
    where: { published: true, visibility: "PUBLIC" },
    orderBy: { name: "asc" },
    select: { name: true, slug: true },
  });
}

export default async function BlogPage() {
  const [posts, categories] = await Promise.all([
    getPublishedPosts(),
    getPublicCategories(),
  ]);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "Aran Network Blog",
    description: BLOG_DESCRIPTION,
    url: `${SITE_URL}/blog`,
    blogPost: posts.map((post) => ({
      "@type": "BlogPosting",
      headline: post.title,
      url: `${SITE_URL}/blog/${post.slug}`,
      ...(post.publishedAt
        ? { datePublished: post.publishedAt.toISOString() }
        : {}),
      ...(post.featuredImage ? { image: post.featuredImage } : {}),
    })),
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <Breadcrumb items={[{ name: "Home", path: "/" }, { name: "Blog" }]} />

      <section className="bg-dark text-white">
        <div className="container mx-auto px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-accent">
            Aran Network Blog
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Security and smart living, made clearer.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/80">
            Expert tips and practical ideas for safer homes, smarter spaces and
            reliable networks in Trichy.
          </p>
        </div>
      </section>

      <section
        aria-label="Blog"
        className="container mx-auto px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        {categories.length > 0 && (
          <nav aria-labelledby="blog-categories-heading" className="mb-10">
            <h2
              id="blog-categories-heading"
              className="text-xl font-bold text-dark"
            >
              Browse by category
            </h2>
            <ul className="mt-4 flex flex-wrap gap-3">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={`/blog/category/${category.slug}`}
                    className="inline-flex max-w-full items-center rounded-full bg-secondary px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-white"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">
              From our team
            </p>
            <h2 className="mt-2 text-2xl font-bold text-dark sm:text-3xl">
              Latest articles
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            {posts.length} {posts.length === 1 ? "article" : "articles"}
          </p>
        </div>

        {posts.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {posts.map((post, index) => (
              <BlogPostCard
                key={post.id}
                post={post}
                category={post.category}
                featured={index === 0}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
            <BookOpenText aria-hidden="true" className="mx-auto size-10 text-primary" />
            <h3 className="mt-4 text-xl font-semibold text-dark">
              New articles are on the way
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-slate-600">
              Check back soon for practical security, smart living and
              networking advice from Aran Network.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
