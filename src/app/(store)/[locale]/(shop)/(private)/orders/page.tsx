import type { Metadata } from "next";
import Orders from "@/storefront/pages/Orders";
import { seoText } from "@/storefront/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return { title: seoText(locale, "ordersTitle") };
}

export default function Page() {
  return <Orders />;
}
