import Image from "next/image";
import Link from "next/link";
import type { BreadcrumbItem, Product, ProductCategory } from "@/types";
import Breadcrumb from "@/components/Breadcrumb";

function ProductCard({ product, category }: { product: Product; category: ProductCategory }) {
  const ProductIcon = product.icon ?? category.icon;

  return (
    <Link
      href={product.path}
      className="group flex h-full flex-col overflow-hidden rounded-xl bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            unoptimized
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <ProductIcon className="size-12 text-primary" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h2 className="text-xl font-bold text-dark transition-colors group-hover:text-primary">
          {product.name}
        </h2>
        <p className="mt-3 flex-1 text-gray-600">
          {product.tagline ?? product.description}
        </p>
        <span className="mt-5 font-semibold text-primary">
          View Product Details <span aria-hidden="true">&rarr;</span>
        </span>
      </div>
    </Link>
  );
}

export default function ProductCategoryPage({
  category,
}: {
  category: ProductCategory;
}) {
  const breadcrumbItems: BreadcrumbItem[] = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: category.name },
  ];
  const CategoryIcon = category.icon;

  return (
    <>
      <Breadcrumb items={breadcrumbItems} />
      <header className="relative overflow-hidden bg-dark py-16 text-white md:py-24">
        {category.imageUrl && (
          <Image
            src={category.imageUrl}
            alt=""
            fill
            sizes="100vw"
            unoptimized
            className="object-cover opacity-30"
          />
        )}
        <div className="absolute inset-0 bg-black/50" aria-hidden="true" />
        <div className="relative container mx-auto px-4 text-center sm:px-6 lg:px-8">
          <CategoryIcon
            aria-hidden="true"
            className="mx-auto mb-5 size-12 text-white"
          />
          <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
            {category.name}
          </h1>
          <p className="mx-auto mt-5 max-w-3xl text-lg text-gray-200">
            {category.description}
          </p>
        </div>
      </header>

      <section
        aria-labelledby="category-products-heading"
        className="bg-secondary py-16 md:py-24"
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-semibold text-primary">Explore this category</p>
              <h2
                id="category-products-heading"
                className="mt-2 text-3xl font-bold text-dark"
              >
                {category.name} Products
              </h2>
            </div>
            <p className="text-gray-600">
              {category.products.length}{" "}
              {category.products.length === 1 ? "product" : "products"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {category.products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                category={category}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
