import type { Metadata } from "next";
import Wishlist from "@/storefront/pages/Wishlist";
import { seoText } from "@/storefront/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { title: seoText(locale, "wishlistTitle") };
}

export default function Page() {
  return <Wishlist />;
}
