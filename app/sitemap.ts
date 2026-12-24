import type { MetadataRoute } from "next";
import { ALL_PRODUCTS, PRODUCT_CATEGORIES } from "@/constants";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const paths = [
    "/",
    "/about",
    "/products",
    "/contact",
    ...PRODUCT_CATEGORIES.map((category) => category.path),
    ...ALL_PRODUCTS.map((product) => product.path),
  ];

  const [posts, categories] = await Promise.all([
    prisma.post.findMany({
      where: { status: "PUBLISHED", noIndex: false },
      select: {
        slug: true,
        canonicalUrl: true,
        updatedAt: true,
      },
    }),
    prisma.category.findMany({
      where: { published: true, visibility: "PUBLIC" },
      select: {
        slug: true,
        robots: true,
      },
    }),
  ]);

  const siteOrigin = new URL(SITE_URL).origin;
  const blogUrls: MetadataRoute.Sitemap = [
    { url: new URL("/blog", SITE_URL).toString() },
    ...categories
      .filter((category) =>
        category.robots
          .split(",")
          .every((directive) => directive.trim().toLowerCase() !== "noindex"),
      )
      .map((category) => ({
        url: new URL(`/blog/category/${category.slug}`, SITE_URL).toString(),
      })),
    ...posts.flatMap((post) => {
      let url: URL;
      try {
        url = new URL(post.canonicalUrl || `/blog/${post.slug}`, SITE_URL);
      } catch {
        return [];
      }
      if (url.origin !== siteOrigin) return [];

      return [{ url: url.toString(), lastModified: post.updatedAt }];
    }),
  ];

  const staticUrls = [...new Set(paths)]
    .filter((path) => path.startsWith("/") && !path.includes("#"))
    .map((path) => ({
      url: path === "/" ? SITE_URL : new URL(path, SITE_URL).toString(),
    }));

  return [...staticUrls, ...blogUrls];
}
