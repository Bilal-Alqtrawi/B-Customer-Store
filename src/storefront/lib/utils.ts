import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  CURRENCY,
  CURRENCY_LOCALE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_COST,
  TAX_RATE,
} from "./constants";
import type { CartSummary, Product, ProductView } from "@/storefront/types/commerce";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function formatPrice(
  amount: number,
  locale = CURRENCY_LOCALE,
  currency = CURRENCY,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

export function calculateShipping(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_COST;
}

export function calculateCartSummary(subtotal: number): CartSummary {
  const tax = subtotal * TAX_RATE;
  const shipping = calculateShipping(subtotal);
  return {
    itemCount: 0,
    subtotal,
    tax,
    shipping,
    total: subtotal + tax + shipping,
  };
}

const PLACEHOLDER_IMAGE = "https://placehold.co/600x600/f5f5f5/999?text=Product";

export function toProductView(product: Product): ProductView {
  const images = product.image_urls?.length
    ? product.image_urls.slice(0, 4)
    : [PLACEHOLDER_IMAGE];

  return {
    id: product.id,
    name: product.name,
    nameAr: product.name_ar ?? null,
    slug: product.slug,
    description: product.description,
    descriptionAr: product.description_ar ?? null,
    longDescription: product.long_description ?? null,
    longDescriptionAr: product.long_description_ar ?? null,
    price: Number(product.price),
    image: images[0],
    images,
    stock: product.stock,
    rating: Number(product.rating),
    reviewCount: product.review_count,
    categoryName: product.categories?.title_en || product.categories?.name,
    categoryNameAr: product.categories?.title_ar || undefined,
    categorySlug: product.categories?.slug,
    isFeatured: product.is_featured,
  };
}

export function generateTransactionId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 10).toUpperCase();
  return `TXN-${timestamp}-${random}`;
}

type Titled = { name?: string | null; title_en?: string | null; title_ar?: string | null };

/** Category title in the store language (Arabic falls back to English). */
export function categoryTitle(category: Titled | null | undefined, lang: string): string {
  if (!category) return "";
  const en = category.title_en || category.name || "";
  return lang === "ar" ? category.title_ar || en : en;
}

/** Category label of a product card in the store language. */
export function productCategoryLabel(
  product: { categoryName?: string; categoryNameAr?: string },
  lang: string,
): string | undefined {
  return lang === "ar" ? product.categoryNameAr || product.categoryName : product.categoryName;
}

type ProductTexts = Pick<
  ProductView,
  "name" | "nameAr" | "description" | "descriptionAr" | "longDescription" | "longDescriptionAr"
>;

const pick = (lang: string, en?: string | null, ar?: string | null) =>
  ((lang === "ar" && ar?.trim()) || en || "").trim();

/** Product title in the store language (Arabic falls back to English). */
export function productName(p: Partial<ProductTexts> | null | undefined, lang: string): string {
  return p ? pick(lang, p.name, p.nameAr) : "";
}

/** Short description in the store language (cards, "About this item", SEO). */
export function productSummary(p: Partial<ProductTexts> | null | undefined, lang: string): string {
  return p ? pick(lang, p.description, p.descriptionAr) : "";
}

/** Full description in the store language; only falls back to English full text. */
export function productDetails(p: Partial<ProductTexts> | null | undefined, lang: string): string {
  return p ? pick(lang, p.longDescription, p.longDescriptionAr) : "";
}
