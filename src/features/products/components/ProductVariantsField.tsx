"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { VariantsInput } from "@/services/api/products";
import type { Product } from "@/types/commerce";
import {
  MAX_OPTIONS,
  MAX_VALUES,
  MAX_VARIANTS,
  combinations,
  newId,
  normalizeOptions,
  normalizeVariants,
  variantKey,
  variantLabel,
  type OptionKind,
  type ProductOption,
} from "@/storefront/lib/variants";

/** One combination row while editing (strings so Arabic digits / empty values are allowed). */
interface RowDraft {
  price: string;
  stock: string;
  sku: string;
  active: boolean;
  /** "" = no specific image, "0".."3" = gallery index */
  image: string;
}

export interface VariantsDraft {
  options: ProductOption[];
  rows: Record<string, RowDraft>;
  /** The product had options when the dialog opened (so clearing them must be saved). */
  hadOptions: boolean;
}

const EMPTY_ROW: RowDraft = { price: "", stock: "0", sku: "", active: true, image: "" };

export function draftFromProduct(product: Product | null): VariantsDraft {
  const options = normalizeOptions(product?.options);
  const rows: Record<string, RowDraft> = {};
  for (const v of normalizeVariants(product?.product_variants)) {
    rows[variantKey(v.values)] = {
      price: v.price === null ? "" : String(v.price),
      stock: String(v.stock),
      sku: v.sku ?? "",
      active: v.isActive,
      image: v.imageIndex === null ? "" : String(v.imageIndex),
    };
  }
  return { options, rows, hadOptions: options.length > 0 };
}

const latin = (v: string) =>
  v
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٫,]/g, ".");

/** Draft → payload for the RPC, or an error key (products.variants.errors.*). */
export function draftToInput(d: VariantsDraft): { ok: true; value: VariantsInput | null } | { ok: false; error: string } {
  if (!d.options.length) return { ok: true, value: d.hadOptions ? { options: [], variants: [] } : null };
  for (const o of d.options) {
    if (!o.name.en.trim() && !o.name.ar.trim()) return { ok: false, error: "optionName" };
    if (!o.values.length) return { ok: false, error: "optionValues" };
  }
  const options = normalizeOptions(d.options);
  const combos = combinations(options);
  if (combos.length > MAX_VARIANTS) return { ok: false, error: "tooMany" };

  const variants: VariantsInput["variants"] = [];
  for (const values of combos) {
    const r = d.rows[variantKey(values)] ?? EMPTY_ROW;
    const stock = Number(latin(r.stock || "0"));
    const price = r.price.trim() ? Number(latin(r.price)) : null;
    if (!Number.isInteger(stock) || stock < 0) return { ok: false, error: "stock" };
    if (price !== null && (!Number.isFinite(price) || price < 0)) return { ok: false, error: "price" };
    variants.push({
      option_values: values,
      price,
      stock,
      sku: r.sku.trim() || null,
      is_active: r.active,
      image_index: r.image === "" ? null : Number(r.image),
    });
  }
  return { ok: true, value: { options, variants } };
}

const PRESETS: Record<string, { en: string; ar: string }[]> = {
  clothes: ["XS", "S", "M", "L", "XL", "XXL"].map((s) => ({ en: s, ar: s })),
  shoes: Array.from({ length: 10 }, (_, i) => String(36 + i)).map((s) => ({ en: s, ar: s })),
};

function ValueAdder({ option, onAdd }: { option: ProductOption; onAdd: (values: { en: string; ar: string; hex?: string }[]) => void }) {
  const t = useTranslations("products.variants");
  const [en, setEn] = useState("");
  const [ar, setAr] = useState("");
  const [hex, setHex] = useState("#111827");

  const add = () => {
    // "S, M, L" adds three values at once; Arabic labels are matched by position.
    const ens = en.split(/[,،]/).map((s) => s.trim());
    const ars = ar.split(/[,،]/).map((s) => s.trim());
    const count = Math.max(ens.length, ars.length);
    const list = Array.from({ length: count }, (_, i) => ({
      en: ens[i] || ars[i] || "",
      ar: ars[i] || ens[i] || "",
      ...(option.kind === "color" ? { hex } : {}),
    })).filter((v) => v.en || v.ar);
    if (!list.length) return;
    onAdd(list);
    setEn("");
    setAr("");
  };

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-32 flex-1 space-y-1">
        <Label className="text-muted-foreground text-xs">{t("valueEn")}</Label>
        <Input
          dir="ltr"
          value={en}
          maxLength={120}
          placeholder={option.kind === "color" ? "Black" : option.kind === "size" ? "S, M, L" : ""}
          onChange={(e) => setEn(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
        />
      </div>
      <div className="min-w-32 flex-1 space-y-1">
        <Label className="text-muted-foreground text-xs">{t("valueAr")}</Label>
        <Input
          dir="rtl"
          value={ar}
          maxLength={120}
          placeholder={option.kind === "color" ? "أسود" : ""}
          onChange={(e) => setAr(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
        />
      </div>
      {option.kind === "color" && (
        <div className="space-y-1">
          <Label className="text-muted-foreground text-xs">{t("swatch")}</Label>
          <input
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="border-input h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1"
            aria-label={t("swatch")}
          />
        </div>
      )}
      <Button type="button" variant="secondary" onClick={add} disabled={option.values.length >= MAX_VALUES}>
        <Plus className="size-4" />
        {t("addValue")}
      </Button>
    </div>
  );
}

export function ProductVariantsField({
  value,
  onChange,
  basePrice,
  imageCount,
  disabled,
}: {
  value: VariantsDraft;
  onChange: (next: VariantsDraft) => void;
  basePrice: string;
  imageCount: number;
  disabled?: boolean;
}) {
  const t = useTranslations("products.variants");
  const [bulkStock, setBulkStock] = useState("");
  const { options, rows } = value;

  const setOptions = (next: ProductOption[]) => onChange({ ...value, options: next });
  const patchOption = (i: number, patch: Partial<ProductOption>) =>
    setOptions(options.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  const addOption = (kind: OptionKind) =>
    setOptions([
      ...options,
      {
        id: newId("o"),
        kind,
        name:
          kind === "size"
            ? { en: "Size", ar: "المقاس" }
            : kind === "color"
              ? { en: "Colour", ar: "اللون" }
              : { en: "", ar: "" },
        values: [],
      },
    ]);
  const setRow = (key: string, patch: Partial<RowDraft>) =>
    onChange({ ...value, rows: { ...rows, [key]: { ...(rows[key] ?? EMPTY_ROW), ...patch } } });

  const ready = options.length > 0 && options.every((o) => o.values.length > 0);
  const combos = ready ? combinations(options) : [];
  const totalStock = combos.reduce((n, c) => {
    const r = rows[variantKey(c)] ?? EMPTY_ROW;
    return n + (r.active ? Number(latin(r.stock || "0")) || 0 : 0);
  }, 0);

  return (
    <div className={cn("space-y-4", disabled && "pointer-events-none opacity-60")}>
      <p className="text-muted-foreground text-xs">{t("intro")}</p>

      {options.map((o, i) => (
        <div key={o.id} className="space-y-3 rounded-2xl border border-border/60 p-4">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-32 flex-1 space-y-1">
              <Label className="text-muted-foreground text-xs">{t("nameEn")}</Label>
              <Input dir="ltr" value={o.name.en} maxLength={40} onChange={(e) => patchOption(i, { name: { ...o.name, en: e.target.value } })} />
            </div>
            <div className="min-w-32 flex-1 space-y-1">
              <Label className="text-muted-foreground text-xs">{t("nameAr")}</Label>
              <Input dir="rtl" value={o.name.ar} maxLength={40} onChange={(e) => patchOption(i, { name: { ...o.name, ar: e.target.value } })} />
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">{t("kind")}</Label>
              <select
                value={o.kind}
                onChange={(e) => patchOption(i, { kind: e.target.value as OptionKind })}
                className="border-input bg-background h-9 rounded-md border px-3 text-sm"
              >
                <option value="size">{t("kinds.size")}</option>
                <option value="color">{t("kinds.color")}</option>
                <option value="text">{t("kinds.text")}</option>
              </select>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label={t("removeOption")} onClick={() => setOptions(options.filter((_, j) => j !== i))}>
              <Trash2 className="size-4" />
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {o.values.map((v) => (
              <span key={v.id} className="bg-muted/60 inline-flex items-center gap-2 rounded-full py-1 ps-2 pe-1 text-sm">
                {o.kind === "color" && (
                  <input
                    type="color"
                    value={v.hex ?? "#d6d3d1"}
                    aria-label={t("swatch")}
                    onChange={(e) =>
                      patchOption(i, { values: o.values.map((x) => (x.id === v.id ? { ...x, hex: e.target.value } : x)) })
                    }
                    className="size-5 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  />
                )}
                <span>{v.label.en}</span>
                {v.label.ar !== v.label.en && <span className="text-muted-foreground" dir="rtl">{v.label.ar}</span>}
                <button
                  type="button"
                  aria-label={t("removeValue")}
                  onClick={() => patchOption(i, { values: o.values.filter((x) => x.id !== v.id) })}
                  className="hover:bg-background rounded-full p-0.5"
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            {o.values.length === 0 && <span className="text-muted-foreground text-sm">{t("noValues")}</span>}
          </div>

          <ValueAdder
            option={o}
            onAdd={(list) =>
              patchOption(i, {
                values: [
                  ...o.values,
                  ...list
                    .filter((n) => !o.values.some((x) => x.label.en.toLowerCase() === n.en.toLowerCase()))
                    .map((n) => ({ id: newId("v"), label: { en: n.en, ar: n.ar }, ...(n.hex ? { hex: n.hex } : {}) })),
                ].slice(0, MAX_VALUES),
              })
            }
          />
          {o.kind === "size" && (
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-muted-foreground">{t("presets")}</span>
              {(["clothes", "shoes"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  className="hover:border-gold rounded-full border px-2.5 py-0.5"
                  onClick={() =>
                    patchOption(i, {
                      values: [
                        ...o.values,
                        ...PRESETS[p]
                          .filter((n) => !o.values.some((x) => x.label.en === n.en))
                          .map((n) => ({ id: newId("v"), label: n })),
                      ].slice(0, MAX_VALUES),
                    })
                  }
                >
                  {t(`preset.${p}`)}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}

      {options.length < MAX_OPTIONS && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => addOption("size")}>
            <Plus className="size-4" /> {t("addSize")}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => addOption("color")}>
            <Plus className="size-4" /> {t("addColor")}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => addOption("text")}>
            <Plus className="size-4" /> {t("addOther")}
          </Button>
        </div>
      )}

      {combos.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="text-sm font-semibold">
              {t("combinations", { count: combos.length })} · {t("totalStock", { count: totalStock })}
            </p>
            <div className="flex items-end gap-2">
              <Input
                dir="ltr"
                inputMode="numeric"
                className="w-24"
                placeholder={t("stock")}
                value={bulkStock}
                onChange={(e) => setBulkStock(e.target.value)}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (!bulkStock.trim()) return;
                  const next = { ...rows };
                  for (const c of combos) next[variantKey(c)] = { ...(next[variantKey(c)] ?? EMPTY_ROW), stock: bulkStock };
                  onChange({ ...value, rows: next });
                }}
              >
                {t("applyStock")}
              </Button>
            </div>
          </div>
          {combos.length > MAX_VARIANTS && <p className="text-destructive text-sm">{t("errors.tooMany")}</p>}
          <div className="overflow-x-auto rounded-xl border border-border/60">
            <table className="w-full min-w-[36rem] text-sm">
              <thead className="bg-muted/40 text-muted-foreground text-xs">
                <tr>
                  <th className="px-3 py-2 text-start">{t("variant")}</th>
                  <th className="px-3 py-2 text-start">{t("price")}</th>
                  <th className="px-3 py-2 text-start">{t("stock")}</th>
                  <th className="px-3 py-2 text-start">{t("sku")}</th>
                  {imageCount > 1 && <th className="px-3 py-2 text-start">{t("image")}</th>}
                  <th className="px-3 py-2 text-start">{t("active")}</th>
                </tr>
              </thead>
              <tbody>
                {combos.slice(0, MAX_VARIANTS).map((c) => {
                  const key = variantKey(c);
                  const r = rows[key] ?? EMPTY_ROW;
                  return (
                    <tr key={key} className={cn("border-t border-border/50", !r.active && "opacity-50")}>
                      <td className="px-3 py-2 font-medium whitespace-nowrap">{variantLabel(options, c, "en")}</td>
                      <td className="px-3 py-2">
                        <Input
                          dir="ltr"
                          inputMode="decimal"
                          className="h-8 w-24"
                          placeholder={basePrice || "—"}
                          value={r.price}
                          onChange={(e) => setRow(key, { price: e.target.value })}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          dir="ltr"
                          inputMode="numeric"
                          className="h-8 w-20"
                          value={r.stock}
                          onChange={(e) => setRow(key, { stock: e.target.value })}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input className="h-8 w-28" maxLength={60} value={r.sku} onChange={(e) => setRow(key, { sku: e.target.value })} />
                      </td>
                      {imageCount > 1 && (
                        <td className="px-3 py-2">
                          <select
                            value={r.image}
                            onChange={(e) => setRow(key, { image: e.target.value })}
                            className="border-input bg-background h-8 rounded-md border px-2 text-sm"
                          >
                            <option value="">—</option>
                            {Array.from({ length: imageCount }, (_, i) => (
                              <option key={i} value={String(i)}>
                                {i + 1}
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td className="px-3 py-2">
                        <Switch checked={r.active} onCheckedChange={(v) => setRow(key, { active: v })} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-muted-foreground text-xs">{t("priceHint")}</p>
        </div>
      )}
    </div>
  );
}
