import type { Metadata } from "next";
import Checkout from "@/storefront/pages/Checkout";
import { seoText } from "@/storefront/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { title: seoText(locale, "checkoutTitle") };
}

export default function Page() {
  return <Checkout />;
}
