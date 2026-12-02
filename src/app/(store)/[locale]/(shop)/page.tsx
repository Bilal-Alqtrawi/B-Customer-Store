import type { Metadata } from "next";
import Home from "@/storefront/pages/Home";
import Intro from "@/storefront/components/experience/Intro";
import { alternatesFor, seoText } from "@/storefront/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: { absolute: seoText(locale, "homeTitle") },
    description: seoText(locale, "homeDescription"),
    alternates: alternatesFor(locale, "/"),
  };
}

export default function Page() {
  return (
    <>
      <Intro />
      <Home />
    </>
  );
}
