import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { getPricing } from "./pricing";
import { normalizeOptions, normalizeVariants } from "./variants";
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

/** Currency comes from Store settings in the dashboard (`lib/pricing.ts`). */
export function formatPrice(
  amount: number,
  locale = "en-US",
  currency = getPricing().currency,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

/**
 * Same rule as `place_guest_order` (migration 013): free from the threshold, else the
 * chosen delivery zone's fee, else the flat fee from Store settings.
 */
export function calculateShipping(subtotal: number, zoneFee?: number | null): number {
  const { freeShippingThreshold, shippingFee } = getPricing();
  if (freeShippingThreshold !== null && subtotal >= freeShippingThreshold) return 0;
  return zoneFee ?? shippingFee;
}

export function calculateCartSummary(subtotal: number, zoneFee?: number | null): CartSummary {
  const tax = Math.round(subtotal * getPricing().taxRate * 100) / 100;
  const shipping = calculateShipping(subtotal, zoneFee);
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
    ...variantFields(product),
  };
}

/** Card price: "₪50" or "from ₪50" when sizes/colours have different prices. */
export function cardPrice(
  product: { price: number; variants?: { price: number | null; isActive: boolean }[] },
  fromLabel: (price: string) => string,
): string {
  const prices = (product.variants ?? []).filter((v) => v.isActive).map((v) => v.price ?? product.price);
  if (!prices.length) return formatPrice(product.price);
  const min = Math.min(...prices);
  return Math.max(...prices) > min ? fromLabel(formatPrice(min)) : formatPrice(min);
}

function variantFields(product: Product) {
  const options = normalizeOptions(product.options);
  const variants = normalizeVariants(product.product_variants).filter((v) => v.isActive);
  return { options, variants, hasVariants: options.length > 0 && variants.length > 0 };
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
