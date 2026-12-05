import type { Metadata } from "next";
import Cart from "@/storefront/pages/Cart";
import { seoText } from "@/storefront/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { title: seoText(locale, "cartTitle") };
}

export default function Page() {
  return <Cart />;
}
