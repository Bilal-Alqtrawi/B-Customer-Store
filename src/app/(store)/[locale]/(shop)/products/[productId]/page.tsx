import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import Product from "@/storefront/pages/Product";
import { getProductById } from "@/storefront/services/products.service";
import { alternatesFor, ogLocale, seoText } from "@/storefront/lib/seo";
import { getSiteUrl } from "@/storefront/lib/site";
import { productDetails, productName, productSummary } from "@/storefront/lib/utils";
import { getPricing } from "@/storefront/lib/pricing";

export const revalidate = 300;

const loadProduct = cache(async (id: string) => {
  try {
    return await getProductById(id);
  } catch {
    return null;
  }
});

type Props = { params: Promise<{ locale: string; productId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, productId } = await params;
  const product = await loadProduct(productId);
  if (!product) return { robots: { index: false } };

  const name = productName(product, locale);
  const description = (
    productSummary(product, locale) ||
    productDetails(product, locale) ||
    seoText(locale, "productFallbackDescription", { name })
  )
    .replace(/\s+/g, " ")
    .slice(0, 160);
  return {
    title: name,
    description,
    alternates: alternatesFor(locale, `/products/${productId}`),
    openGraph: {
      type: "website",
      locale: ogLocale(locale),
      title: name,
      description,
      images: product.image ? [{ url: product.image }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: name,
      description,
      images: product.image ? [product.image] : undefined,
    },
  };
}

export default async function Page({ params }: Props) {
  const { locale, productId } = await params;
  const product = await loadProduct(productId);
  if (!product) notFound();

  const queryClient = new QueryClient();
  queryClient.setQueryData(["product", productId], product);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productName(product, locale),
    description: productSummary(product, locale) || productDetails(product, locale) || undefined,
    image: product.images?.length ? product.images : product.image,
    sku: product.slug,
    category: product.categoryName,
    ...(product.reviewCount > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: product.rating,
        reviewCount: product.reviewCount,
      },
    }),
    url: `${getSiteUrl()}/${locale}/products/${productId}`,
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: getPricing().currency,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Product productId={productId} />
    </HydrationBoundary>
  );
}
