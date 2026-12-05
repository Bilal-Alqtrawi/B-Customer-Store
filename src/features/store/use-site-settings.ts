"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { z } from "zod";

import { getSiteSettings, saveSiteSettings } from "@/services/api/store-content";
import type { StoreSettings } from "@/storefront/lib/store-settings";

export const SITE_SETTINGS_KEY = ["admin", "site-settings"];

export function useSiteSettings() {
  return useQuery({ queryKey: SITE_SETTINGS_KEY, queryFn: getSiteSettings });
}

export function useSaveSiteSettings() {
  const t = useTranslations("store");
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (s: StoreSettings) => {
      const { pricing, ...content } = s;
      return saveSiteSettings(pricing, content);
    },
    onSuccess: (next) => {
      qc.setQueryData(SITE_SETTINGS_KEY, next);
      toast.success(t("saved"));
    },
    onError: () => toast.error(t("saveFailed")),
  });
}

/** "٣٫٥" or "3,5" → 3.5. Empty → null. Arabic keyboards type Arabic-Indic digits. */
export function parseNumber(v: string): number | null {
  const s = v
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

const httpsUrl = z.union([z.literal(""), z.string().url().startsWith("https://")]);

/** Validation before saving (the DB has CHECKs for the pricing columns too). */
export const settingsSchema = z.object({
  pricing: z.object({
    currency: z.string().regex(/^[A-Z]{3}$/),
    taxRate: z.number().min(0).max(0.5),
    shippingFee: z.number().min(0).max(100000),
    freeShippingThreshold: z.number().min(0).max(10000000).nullable(),
  }),
  logoUrl: httpsUrl,
  contact: z.object({
    email: z.union([z.literal(""), z.string().email()]),
    phone: z.string().max(30),
    whatsapp: z.union([z.literal(""), z.string().regex(/^\+?[\d\s-]{6,20}$/)]),
  }),
  socials: z.object({ instagram: httpsUrl, facebook: httpsUrl, x: httpsUrl, tiktok: httpsUrl }),
  announcement: z.object({
    link: z.union([z.literal(""), z.string().regex(/^\/[\w\-/?=&#%.]*$/), z.string().url().startsWith("https://")]),
  }),
  seo: z.object({ ogImage: httpsUrl }),
});

/** First invalid field path, e.g. "contact.email", or null. */
export function firstSettingsError(s: StoreSettings): string | null {
  const r = settingsSchema.safeParse(s);
  return r.success ? null : r.error.issues[0].path.join(".");
}

/** Store currency for admin money formatting (Store → Settings). ILS until loaded. */
export function useStoreCurrency(): string {
  const { data } = useSiteSettings();
  return data?.pricing.currency ?? "ILS";
}
