import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { getSiteUrl, INFO_PAGES, STORE_LOCALES } from "@/storefront/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  const entry = (path: string, lastModified?: string | null) => ({
    url: `${site}/${STORE_LOCALES[0]}${path}`,
    lastModified: lastModified ? new Date(lastModified) : new Date(),
    alternates: {
      languages: Object.fromEntries(STORE_LOCALES.map((l) => [l, `${site}/${l}${path}`])),
    },
  });

  const items: MetadataRoute.Sitemap = [
    entry(""),
    entry("/products"),
    ...INFO_PAGES.map((slug) => entry(`/${slug}`)),
  ];

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (url && key) {
      const sb = createClient(url, key, { auth: { persistSession: false } });
      const { data } = await sb
        .from("products")
        .select("id, updated_at")
        .eq("is_active", true)
        .limit(5000);
      for (const p of data ?? []) items.push(entry(`/products/${p.id}`, p.updated_at));

      const { data: categories } = await sb
        .from("categories")
        .select("slug, updated_at")
        .eq("is_active", true);
      for (const c of categories ?? [])
        items.push(entry(`/products?category=${encodeURIComponent(c.slug)}`, c.updated_at));
    }
  } catch {
    /* sitemap still works with static entries */
  }
  return items;
}
