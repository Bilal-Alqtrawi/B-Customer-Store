import type { Category } from "@/types/commerce";

type Titled = Pick<Category, "name" | "title_en" | "title_ar">;

/** English title (`title_en`, falling back to `name`). */
export function categoryTitleEn(c: Titled): string {
  return c.title_en || c.name;
}

/** Title in the admin UI language: Arabic on /ar (falls back to English), English otherwise. */
export function categoryTitle(c: Titled, locale: string): string {
  return locale === "ar" ? c.title_ar || categoryTitleEn(c) : categoryTitleEn(c);
}
