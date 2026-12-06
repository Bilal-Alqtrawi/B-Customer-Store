import type { Metadata } from "next";
import { Suspense } from "react";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { getCatalog } from "@/server/catalog";
import Products from "@/storefront/pages/Products";
import { alternatesFor, seoText } from "@/storefront/lib/seo";
import { getCategoryBySlug } from "@/storefront/services/products.service";
import { categoryTitle } from "@/storefront/lib/utils";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Filters that only re-sort or narrow the list: keep them out of the index. */
const NOINDEX_PARAMS = ["search", "sortBy", "minPrice", "maxPrice"];

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const query = await searchParams;
  const slug = typeof query.category === "string" ? query.category : undefined;
  const noindex = NOINDEX_PARAMS.some((p) => query[p] !== undefined);

  const category = slug ? await getCategoryBySlug(slug).catch(() => null) : null;

  if (category) {
    const label = categoryTitle(category, locale); // Arabic title on /ar
    return {
      title: seoText(locale, "categoryTitle", { category: label }),
      description:
        category.description?.slice(0, 160) ||
        seoText(locale, "categoryDescription", { category: label }),
      alternates: alternatesFor(locale, `/products?category=${encodeURIComponent(category.slug)}`),
      openGraph: category.image_url ? { images: [{ url: category.image_url }] } : undefined,
      robots: noindex ? { index: false, follow: true } : undefined,
    };
  }

  return {
    title: seoText(locale, "productsTitle"),
    description: seoText(locale, "productsDescription"),
    alternates: alternatesFor(locale, "/products"),
    // unknown category slug or filtered view: canonical points at /products
    robots: noindex || slug ? { index: false, follow: true } : undefined,
  };
}

export default async function Page({ searchParams }: Props) {
  const query = await searchParams;
  const catalog = await getCatalog();
  const queryClient = new QueryClient();
  if (catalog) {
    // Same keys as useProducts()/useCategories(). The full list feeds the carousel and the
    // price bounds; with no filter in the URL it is also the grid (newest first).
    const all = ["products", undefined, undefined, undefined, undefined, undefined, undefined];
    queryClient.setQueryData(all, catalog.products);
    queryClient.setQueryData(["categories"], catalog.categories);
    const filtered = ["category", "search", "sortBy", "minPrice", "maxPrice"].some((p) => query[p]);
    if (!filtered) {
      queryClient.setQueryData(
        ["products", undefined, undefined, "newest", undefined, undefined, undefined],
        catalog.products,
      );
    }
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Suspense>
        <Products />
      </Suspense>
    </HydrationBoundary>
  );
}
