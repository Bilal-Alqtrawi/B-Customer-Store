import { afterEach, describe, expect, it } from "vitest";

import { DEFAULT_PRICING, normalizeSettings, storeName } from "@/storefront/lib/store-settings";
import { LANDING_KEYS, normalizeSections } from "@/storefront/lib/landing";
import { pageToMarkdown, parsePageMarkdown, toBlocks } from "@/storefront/lib/markdown-page";
import { setPricing } from "@/storefront/lib/pricing";
import { calculateCartSummary, calculateShipping, formatPrice } from "@/storefront/lib/utils";

describe("normalizeSettings", () => {
  it("falls back to defaults for a missing row or bad values", () => {
    expect(normalizeSettings(null).pricing).toEqual(DEFAULT_PRICING);
    const s = normalizeSettings({ currency: "nope", tax_rate: "abc", content: { name: 5, socials: "x" } });
    expect(s.pricing.currency).toBe("ILS");
    expect(s.pricing.taxRate).toBe(0);
    expect(s.pricing.freeShippingThreshold).toBeNull(); // missing ≠ "free from 0"
    expect(s.name).toEqual({ en: "", ar: "" });
    expect(s.socials.instagram).toBe("");
  });

  it("reads numeric strings from Postgres NUMERIC and keeps null free-shipping", () => {
    const s = normalizeSettings({ currency: "ils", tax_rate: "0.1600", shipping_fee: "20.00", free_shipping_threshold: null });
    expect(s.pricing).toEqual({ currency: "ILS", taxRate: 0.16, shippingFee: 20, freeShippingThreshold: null });
  });

  it("store name: locale, then English, then the built-in brand", () => {
    const s = normalizeSettings({ content: { name: { en: "Shop", ar: "" } } });
    expect(storeName(s, "ar")).toBe("Shop");
    expect(storeName(normalizeSettings({}), "en")).toBe("B-Customer");
  });
});

describe("pricing follows the dashboard settings", () => {
  afterEach(() => setPricing(DEFAULT_PRICING));

  it("matches place_guest_order: free from the threshold, else the fee; tax rounded", () => {
    setPricing({ currency: "ILS", taxRate: 0.16, shippingFee: 20, freeShippingThreshold: 200 });
    expect(calculateShipping(199.99)).toBe(20);
    expect(calculateShipping(200)).toBe(0);
    expect(calculateCartSummary(10.55).tax).toBe(1.69);
    expect(formatPrice(5)).toContain("₪");
  });

  it("never free when the threshold is empty", () => {
    setPricing({ ...DEFAULT_PRICING, freeShippingThreshold: null });
    expect(calculateShipping(1_000_000)).toBe(DEFAULT_PRICING.shippingFee);
  });
});

describe("normalizeSections", () => {
  it("returns every section once, sorted, with only non-empty string overrides", () => {
    const out = normalizeSections([
      { key: "newsletter", enabled: false, sort_order: 1, content: { en: { "home.join": "Go", x: "", y: 3 }, ar: null } },
      { key: "evil", enabled: true, sort_order: 0, content: {} },
    ]);
    expect(out.map((s) => s.key).sort()).toEqual([...LANDING_KEYS].sort());
    expect(out[0]).toMatchObject({ key: "newsletter", enabled: false, content: { en: { "home.join": "Go" }, ar: {} } });
  });
});

describe("markdown pages", () => {
  it("splits intro and ## sections, and round-trips the built-in shape", () => {
    const page = { intro: "Hello.", sections: [{ title: "One", body: "Text" }, { title: "Two", body: "- a\n- b" }] };
    expect(parsePageMarkdown(pageToMarkdown(page))).toEqual(page);
  });

  it("turns bullets into lists and never keeps HTML as markup", () => {
    expect(toBlocks("Line one\nline two\n\n- a\n- <b>b</b>")).toEqual([
      { type: "p", text: "Line one line two" },
      { type: "ul", items: ["a", "<b>b</b>"] },
    ]);
  });
});
