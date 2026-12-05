"use client";

import { useTranslation } from "react-i18next";
import { cn } from "@/storefront/lib/utils";
import { isValueAvailable, type ProductOption, type Variant } from "@/storefront/lib/variants";

/**
 * Option pickers for the product page: colour swatches, size/text buttons.
 * Values that can't be bought with the other picks are crossed out but stay clickable,
 * so the customer can switch colour first and see which sizes exist.
 */
export default function VariantPicker({
  options,
  variants,
  selection,
  onChange,
  showErrors = false,
}: {
  options: ProductOption[];
  variants: Variant[];
  selection: (string | undefined)[];
  onChange: (next: (string | undefined)[]) => void;
  /** Highlight options still missing (after "Add to cart" was pressed). */
  showErrors?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "ar" ? "ar" : "en";

  return (
    <div className="space-y-5">
      {options.map((option, index) => {
        const picked = option.values.find((v) => v.id === selection[index]);
        const missing = showErrors && !picked;
        return (
          <fieldset key={option.id} className="space-y-3">
            <legend className={cn("text-sm font-semibold", missing ? "text-red-600" : "text-gray-800")}>
              {option.name[lang]}
              {picked ? (
                <span className="text-muted ms-2 font-normal">{picked.label[lang]}</span>
              ) : (
                missing && <span className="ms-2 font-normal">{t("products.selectOption", { name: option.name[lang] })}</span>
              )}
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {option.values.map((value) => {
                const active = selection[index] === value.id;
                const available = isValueAvailable(variants, selection, index, value.id);
                const select = () => {
                  const next = [...selection];
                  next[index] = active ? undefined : value.id;
                  onChange(next);
                };
                if (option.kind === "color") {
                  return (
                    <button
                      key={value.id}
                      type="button"
                      onClick={select}
                      aria-pressed={active}
                      aria-label={value.label[lang]}
                      title={available ? value.label[lang] : `${value.label[lang]} · ${t("products.outOfStock")}`}
                      className={cn(
                        "relative size-10 rounded-full border-2 p-0.5 transition-all",
                        active ? "border-ink scale-110" : "border-line hover:border-gold",
                        !available && "opacity-40",
                      )}
                    >
                      <span
                        className="block size-full rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: value.hex || "#d6d3d1" }}
                      />
                      {!available && (
                        <span className="absolute inset-0 m-auto h-0.5 w-full rotate-45 bg-red-500/80" aria-hidden />
                      )}
                    </button>
                  );
                }
                return (
                  <button
                    key={value.id}
                    type="button"
                    onClick={select}
                    aria-pressed={active}
                    className={cn(
                      "min-w-12 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all",
                      active ? "border-ink bg-ink text-ivory" : "border-line text-foreground hover:border-gold bg-white",
                      !available && !active && "text-muted line-through decoration-red-500/70",
                    )}
                  >
                    {value.label[lang]}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
