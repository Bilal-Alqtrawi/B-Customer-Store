import { describe, expect, it } from "vitest";
import {
  combinations,
  findVariant,
  isValueAvailable,
  normalizeOptions,
  normalizeVariants,
  priceRange,
  variantLabel,
} from "@/storefront/lib/variants";
import { calculateShipping } from "@/storefront/lib/utils";
import { normalizeSettings } from "@/storefront/lib/store-settings";

const options = normalizeOptions([
  { id: "o1", name: { en: "Size", ar: "المقاس" }, kind: "size", values: [{ id: "s", label: { en: "S" } }, { id: "m", label: { en: "M" } }] },
  { id: "o2", name: { en: "Colour" }, kind: "color", values: [{ id: "bk", label: { en: "Black", ar: "أسود" }, hex: "#000000" }, { id: "rd", label: { en: "Red", ar: "أحمر" }, hex: "nope" }] },
]);
const variants = normalizeVariants([
  { id: "1", option_values: ["s", "bk"], price: null, stock: 3, is_active: true },
  { id: "2", option_values: ["s", "rd"], price: "60", stock: 0, is_active: true },
  { id: "3", option_values: ["m", "bk"], price: 55, stock: 2, is_active: true },
  { id: "4", option_values: ["m", "rd"], price: 70, stock: 5, is_active: false },
]);

describe("variants", () => {
  it("normalizes free-form options: fills the missing language, drops bad hex", () => {
    expect(options[1].name).toEqual({ en: "Colour", ar: "Colour" });
    expect(options[0].values[0].label).toEqual({ en: "S", ar: "S" });
    expect(options[1].values[1].hex).toBeUndefined();
    expect(normalizeOptions([{ id: "x", name: { en: "Empty" }, values: [] }])).toEqual([]);
  });

  it("builds every combination in option order", () => {
    expect(combinations(options)).toEqual([["s", "bk"], ["s", "rd"], ["m", "bk"], ["m", "rd"]]);
    expect(combinations([])).toEqual([]);
  });

  it("finds active variants only and needs a full selection", () => {
    expect(findVariant(variants, ["m", "bk"])?.id).toBe("3");
    expect(findVariant(variants, ["m", undefined])).toBeUndefined();
    expect(findVariant(variants, ["m", "rd"])).toBeUndefined(); // inactive
  });

  it("greys out values that cannot be bought with the other picks", () => {
    expect(isValueAvailable(variants, ["s", undefined], 1, "rd")).toBe(false); // stock 0
    expect(isValueAvailable(variants, ["s", undefined], 1, "bk")).toBe(true);
    expect(isValueAvailable(variants, [undefined, "rd"], 0, "m")).toBe(false); // inactive
  });

  it("labels in both languages and shows the price range", () => {
    expect(variantLabel(options, ["m", "bk"], "ar")).toBe("M / أسود");
    expect(priceRange(50, variants)).toEqual({ min: 50, max: 60 });
  });
});

describe("delivery fee and payment settings", () => {
  it("uses the zone fee, still free from the threshold", () => {
    expect(calculateShipping(100, 30)).toBe(30);
    expect(calculateShipping(100)).toBe(20); // flat default
  });

  it("cash on delivery is on and transfer off unless the dashboard says otherwise", () => {
    expect(normalizeSettings({ content: {} }).payments).toMatchObject({ cod: true, transfer: false });
    expect(normalizeSettings({ content: { payments: { cod: false, transfer: true } } }).payments).toMatchObject({ cod: false, transfer: true });
  });
});
