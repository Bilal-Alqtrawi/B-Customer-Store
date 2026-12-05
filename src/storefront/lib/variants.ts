/**
 * Product options and variants (migration 013). Pure module: store, admin and tests.
 *
 * The merchant defines any options with free values in the dashboard:
 *   options  = [{ id, name{en,ar}, kind: "color"|"size"|"text", values: [{ id, label{en,ar}, hex? }] }]
 *   variants = one per combination: values = value ids in option order, own stock/price.
 */

export type OptionKind = "color" | "size" | "text";

export interface OptionValue {
  id: string;
  label: { en: string; ar: string };
  /** Swatch colour for kind "color", e.g. "#1f2937". */
  hex?: string;
}

export interface ProductOption {
  id: string;
  name: { en: string; ar: string };
  kind: OptionKind;
  values: OptionValue[];
}

export interface Variant {
  id: string;
  values: string[];
  /** null = product price */
  price: number | null;
  stock: number;
  sku: string | null;
  isActive: boolean;
  /** Gallery image shown when this variant is picked. */
  imageIndex: number | null;
}

export const MAX_OPTIONS = 3;
export const MAX_VALUES = 30;
export const MAX_VARIANTS = 200;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const HEX = /^#[0-9a-f]{6}$/i;

export function normalizeOptions(raw: unknown): ProductOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, MAX_OPTIONS)
    .map((o): ProductOption | null => {
      if (!o || typeof o !== "object") return null;
      const r = o as Record<string, unknown>;
      const name = (r.name ?? {}) as Record<string, unknown>;
      const kind: OptionKind = r.kind === "color" || r.kind === "size" ? r.kind : "text";
      const values = (Array.isArray(r.values) ? r.values : [])
        .slice(0, MAX_VALUES)
        .map((v): OptionValue | null => {
          if (!v || typeof v !== "object") return null;
          const x = v as Record<string, unknown>;
          const label = (x.label ?? {}) as Record<string, unknown>;
          const en = str(label.en);
          const ar = str(label.ar);
          if (!str(x.id) || (!en && !ar)) return null;
          const hex = str(x.hex);
          return { id: str(x.id), label: { en: en || ar, ar: ar || en }, ...(HEX.test(hex) ? { hex } : {}) };
        })
        .filter((v): v is OptionValue => v !== null);
      const en = str(name.en);
      const ar = str(name.ar);
      if (!str(r.id) || (!en && !ar) || values.length === 0) return null;
      return { id: str(r.id), name: { en: en || ar, ar: ar || en }, kind, values };
    })
    .filter((o): o is ProductOption => o !== null);
}

export interface VariantRow {
  id: string;
  option_values: string[];
  price: number | string | null;
  stock: number;
  sku?: string | null;
  is_active: boolean;
  image_index?: number | null;
}

export function normalizeVariants(rows: VariantRow[] | null | undefined): Variant[] {
  return (rows ?? []).map((r) => ({
    id: r.id,
    values: r.option_values ?? [],
    price: r.price === null || r.price === undefined || r.price === "" ? null : Number(r.price),
    stock: Number(r.stock) || 0,
    sku: r.sku ?? null,
    isActive: r.is_active !== false,
    imageIndex: typeof r.image_index === "number" ? r.image_index : null,
  }));
}

/** Every combination of the option values, in option order (cartesian product). */
export function combinations(options: ProductOption[]): string[][] {
  return options.reduce<string[][]>(
    (acc, o) => acc.flatMap((combo) => o.values.map((v) => [...combo, v.id])),
    options.length ? [[]] : [],
  );
}

export const variantKey = (values: string[]) => values.join("|");

/** Variant matching a full selection (one value per option), or undefined. */
export function findVariant(variants: Variant[], selection: (string | undefined)[]): Variant | undefined {
  if (selection.some((s) => !s)) return undefined;
  const key = variantKey(selection as string[]);
  return variants.find((v) => v.isActive && variantKey(v.values) === key);
}

/**
 * Can `valueId` (for option at `index`) still be bought, given the other picks?
 * Used to grey out sizes that are sold out in the chosen colour.
 */
export function isValueAvailable(
  variants: Variant[],
  selection: (string | undefined)[],
  index: number,
  valueId: string,
): boolean {
  return variants.some(
    (v) =>
      v.isActive &&
      v.stock > 0 &&
      v.values[index] === valueId &&
      selection.every((s, i) => i === index || !s || v.values[i] === s),
  );
}

export function variantLabel(options: ProductOption[], values: string[], lang: string): string {
  return values
    .map((id, i) => {
      const val = options[i]?.values.find((x) => x.id === id);
      return val ? (lang === "ar" ? val.label.ar : val.label.en) : id;
    })
    .join(" / ");
}

/** Price range of the active variants (falls back to the product price). */
export function priceRange(basePrice: number, variants: Variant[]): { min: number; max: number } {
  const prices = variants.filter((v) => v.isActive).map((v) => v.price ?? basePrice);
  if (!prices.length) return { min: basePrice, max: basePrice };
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** Short random id for new options/values (stable once saved). */
export function newId(prefix: string): string {
  return `${prefix}${Math.random().toString(36).slice(2, 8)}`;
}
