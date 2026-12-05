/**
 * Home page sections edited in the dashboard (Store → Landing), table `landing_sections`
 * (migration 010). Pure module shared by the store and the admin.
 *
 * Overrides are keyed by the store i18n key they replace (e.g. "hero.titleLine1"), so a
 * section component only swaps `useTranslation().t` for `useSectionT()`. Empty = default text.
 * Keys starting with "image." / "home.testimonials.*.name|image" have no i18n entry: their
 * default is `fallback` below.
 */

export const LANDING_KEYS = [
  "hero",
  "marquee",
  "features",
  "featured",
  "flash_sale",
  "about",
  "testimonials",
  "newsletter",
] as const;
export type LandingKey = (typeof LANDING_KEYS)[number];

export type FieldKind = "text" | "textarea" | "image" | "lines";

export interface LandingField {
  key: string;
  kind: FieldKind;
  /** Default for keys that are not in the store locale JSON (images, names). */
  fallback?: string;
}

const text = (key: string): LandingField => ({ key, kind: "text" });
const area = (key: string): LandingField => ({ key, kind: "textarea" });
const image = (key: string, fallback: string): LandingField => ({ key, kind: "image", fallback });

export const ABOUT_IMAGE =
  "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2071&auto=format&fit=crop";

export const TESTIMONIAL_PEOPLE = [
  { key: "jane", name: "Jane Doe", image: "https://randomuser.me/api/portraits/women/44.jpg" },
  { key: "john", name: "John Smith", image: "https://randomuser.me/api/portraits/men/32.jpg" },
  { key: "emily", name: "Emily White", image: "https://randomuser.me/api/portraits/women/65.jpg" },
] as const;

export const LANDING_FIELDS: Record<LandingKey, LandingField[]> = {
  hero: [
    text("hero.eyebrow"),
    text("hero.titleLine1"),
    text("hero.titleLine2"),
    text("hero.titleAccent"),
    area("hero.description"),
    text("hero.shopNow"),
    text("hero.explore"),
    text("hero.ring"),
    image("image.hero", ""),
  ],
  marquee: [{ key: "home.marquee", kind: "lines" }],
  features: [
    text("home.featuresLabel"),
    text("home.featuresTitle"),
    ...["shipping", "payment", "support"].flatMap((k) => [
      text(`home.features.${k}.title`),
      area(`home.features.${k}.desc`),
    ]),
  ],
  featured: [text("home.bestChoices"), text("home.featuredProducts"), text("home.exploreAll")],
  flash_sale: [
    text("home.flashSaleEyebrow"),
    text("home.flashSale"),
    area("home.flashSaleText"),
    text("home.shopOffers"),
  ],
  about: [
    text("home.aboutLabel"),
    text("home.aboutHeadline"),
    text("home.philosophy"),
    text("home.philosophyLead"),
    text("home.philosophyHighlight"),
    area("home.philosophyBody"),
    image("image.about", ABOUT_IMAGE),
    ...["quality", "design", "shipping", "support"].flatMap((k) => [
      text(`home.aboutFeatures.${k}.name`),
      area(`home.aboutFeatures.${k}.description`),
    ]),
  ],
  testimonials: [
    text("home.testimonialsLabel"),
    text("home.testimonialsTitle"),
    area("home.testimonialsText"),
    ...TESTIMONIAL_PEOPLE.flatMap((p) => [
      { key: `home.testimonials.${p.key}.name`, kind: "text" as const, fallback: p.name },
      text(`home.testimonials.${p.key}.title`),
      area(`home.testimonials.${p.key}.quote`),
      image(`home.testimonials.${p.key}.image`, p.image),
    ]),
  ],
  newsletter: [
    text("home.newsletterEyebrow"),
    text("home.newsletterTitle"),
    area("home.newsletterText"),
    text("home.join"),
  ],
};

export type Overrides = Record<string, string>;

export interface LandingSection {
  key: LandingKey;
  enabled: boolean;
  sortOrder: number;
  content: { en: Overrides; ar: Overrides };
}

export function isLandingKey(v: unknown): v is LandingKey {
  return typeof v === "string" && (LANDING_KEYS as readonly string[]).includes(v);
}

function cleanOverrides(v: unknown): Overrides {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: Overrides = {};
  for (const [k, val] of Object.entries(v)) {
    if (typeof val === "string" && val.trim()) out[k] = val;
  }
  return out;
}

export interface LandingRow {
  key: string;
  enabled: boolean;
  sort_order: number;
  content: unknown;
}

/** DB rows → every known section once, in display order. Missing rows = defaults. */
export function normalizeSections(rows: LandingRow[] | null | undefined): LandingSection[] {
  const byKey = new Map((rows ?? []).filter((r) => isLandingKey(r.key)).map((r) => [r.key, r]));
  return LANDING_KEYS.map((key, i) => {
    const r = byKey.get(key);
    const c = (r?.content ?? {}) as Record<string, unknown>;
    return {
      key,
      // The newsletter form does not send anything yet, so it starts hidden.
      enabled: r ? r.enabled !== false : key !== "newsletter",
      sortOrder: typeof r?.sort_order === "number" ? r.sort_order : (i + 1) * 10,
      content: { en: cleanOverrides(c.en), ar: cleanOverrides(c.ar) },
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder);
}

export const DEFAULT_SECTIONS: LandingSection[] = normalizeSections([]);
