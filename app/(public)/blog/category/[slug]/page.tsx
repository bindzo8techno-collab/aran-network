import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookOpenText } from "lucide-react";
import Breadcrumb from "@/components/Breadcrumb";
import BlogPostCard from "@/components/blog/BlogPostCard";
import JsonLd from "@/components/JsonLd";
import { prisma } from "@/lib/prisma";
import {
  createPageMetadata,
  SITE_URL,
  truncateDescription,
} from "@/lib/seo";
export const dynamic = "force-dynamic";
const getCategoryArchive = cache((slug: string) =>
  prisma.category.findFirst({
    where: {
      slug,
      published: true,
      visibility: "PUBLIC",
    },
    select: {
      name: true,
      slug: true,
      description: true,
      metaTitle: true,
      metaDescription: true,
      robots: true,
      layout: true,
      published: true,
      visibility: true,
      posts: {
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
        },
      },
    },
  }),
);

type CategoryRouteProps = {
  params: Promise<{ slug: string }>;
};

function getDescription(category: NonNullable<Awaited<ReturnType<typeof getCategoryArchive>>>) {
  return truncateDescription(
    category.metaDescription?.trim() ||
      category.description?.trim() ||
      `Browse the latest ${category.name.toLowerCase()} articles from Aran Network.`,
  );
}

function getRobots(robots: string) {
  const directives = new Set(
    robots.split(",").map((directive) => directive.trim().toLowerCase()),
  );

  return {
    index: !directives.has("noindex"),
    follow: !directives.has("nofollow"),
  };
}

export async function generateMetadata({
  params,
}: CategoryRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryArchive(slug);

  if (!category) {
    notFound();
  }

  const path = `/blog/category/${category.slug}`;
  const title =
    category.metaTitle?.trim() ||
    `${category.name} Guides | Aran Network Blog`;
  const metadataTitle = category.metaTitle?.trim() || `${category.name} Guides`;
  const description = getDescription(category);
  const baseMetadata = createPageMetadata({
    title: metadataTitle,
    description,
    path,
  });

  return {
    ...baseMetadata,
    title,
    robots: getRobots(category.robots),
    openGraph: {
      ...baseMetadata.openGraph,
      title,
      url: path,
      description,
    },
    twitter: {
      ...baseMetadata.twitter,
      title,
      description,
    },
  };
}

export default async function CategoryArchivePage({
  params,
}: CategoryRouteProps) {
  const { slug } = await params;
  const category = await getCategoryArchive(slug);

  if (!category) {
    notFound();
  }

  const description =
    category.description?.trim() ||
    `Explore the latest ${category.name.toLowerCase()} articles from Aran Network.`;
  const isListLayout = category.layout === "LIST";
  const isSingleFeaturedPost =
    category.posts.length === 1 && !isListLayout;
  const gridColumns = isListLayout
    ? "grid-cols-1"
    : isSingleFeaturedPost
      ? "md:grid-cols-2"
      : category.posts.length === 2
        ? "sm:grid-cols-2"
        : category.layout === "GRID_3"
          ? "sm:grid-cols-2 xl:grid-cols-3"
          : "sm:grid-cols-2";
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category.name,
    description,
    url: `${SITE_URL}/blog/category/${category.slug}`,
    isPartOf: {
      "@type": "Blog",
      name: "Aran Network Blog",
      url: `${SITE_URL}/blog`,
    },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: category.posts.map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: post.title,
        url: `${SITE_URL}/blog/${post.slug}`,
      })),
    },
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <Breadcrumb
        items={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: category.name },
        ]}
      />

      <section className="bg-dark text-white">
        <div className="container mx-auto px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.2em] text-accent">
            Aran Network Blog / Category
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            {category.name}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/80">
            {description}
          </p>
        </div>
      </section>

      <section
        aria-label={`${category.name} articles`}
        className="container mx-auto px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">
              Browse this topic
            </p>
            <h2 className="mt-2 text-2xl font-bold text-dark sm:text-3xl">
              {category.name} articles
            </h2>
          </div>
          <p className="text-sm text-slate-500">
            {category.posts.length}{" "}
            {category.posts.length === 1 ? "article" : "articles"}
          </p>
        </div>

        {category.posts.length > 0 ? (
          <div className={`grid gap-6 ${gridColumns}`}>
            {category.posts.map((post, index) => (
              <BlogPostCard
                key={post.id}
                post={post}
                category={category}
                layout={isListLayout ? "list" : "grid"}
                featured={isSingleFeaturedPost}
                eager={index === 0}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center">
            <BookOpenText
              aria-hidden="true"
              className="mx-auto size-10 text-primary"
            />
            <h3 className="mt-4 text-xl font-semibold text-dark">
              No articles in this category yet
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-slate-600">
              Check back soon for new {category.name.toLowerCase()} articles.
            </p>
          </div>
        )}
      </section>
    </>
  );
}
