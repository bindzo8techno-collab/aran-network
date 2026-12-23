import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ALL_PRODUCTS, PRODUCT_CATEGORIES } from "@/constants";
import ProductCategoryPage from "@/site-pages/ProductCategoryPage";
import ProductRouteContent from "@/site-pages/ProductRoute";
import { createPageMetadata, truncateDescription } from "@/lib/seo";

export function generateStaticParams() {
  return [
    ...PRODUCT_CATEGORIES.map((category) => ({ slug: category.id })),
    ...ALL_PRODUCTS.map((product) => ({
      slug: product.path.slice(product.path.lastIndexOf("/") + 1),
    })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = PRODUCT_CATEGORIES.find((item) => item.id === slug);

  if (category) {
    return createPageMetadata({
      title: `${category.name} in Trichy`,
      description: truncateDescription(
        `${category.shortDescription} ${category.description}`
      ),
      path: category.path,
      image: category.imageUrl,
    });
  }

  const product = ALL_PRODUCTS.find(
    (item) => item.path.split("/").pop() === slug
  );

  if (!product) {
    notFound();
  }

  const description = truncateDescription(
    [product.tagline, product.description].filter(Boolean).join(" ")
  );

  return createPageMetadata({
    title: `${product.name} in Trichy`,
    description,
    path: product.path,
    image: product.imageUrl,
  });
}

type ProductRouteProps = {
  params: Promise<{ slug: string }>;
};

export default async function ProductRoute({ params }: ProductRouteProps) {
  const { slug } = await params;
  const category = PRODUCT_CATEGORIES.find((item) => item.id === slug);

  if (category) {
    return <ProductCategoryPage category={category} />;
  }

  const product = ALL_PRODUCTS.find(
    (item) => item.path.split("/").pop() === slug
  );

  if (!product) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-secondary px-4 text-center text-gray-600">
          Loading product information...
        </div>
      }
    >
      <ProductRouteContent slug={slug} />
    </Suspense>
  );
}
