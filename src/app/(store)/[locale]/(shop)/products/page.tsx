import type { Metadata } from "next";
import { Suspense } from "react";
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

export default function Page() {
  return (
    <Suspense>
      <Products />
    </Suspense>
  );
}
