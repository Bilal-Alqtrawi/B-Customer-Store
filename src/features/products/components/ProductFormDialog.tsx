"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch, type Control, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { categoryTitle } from "@/lib/category-title";
import { cn } from "@/lib/utils";
import type { GalleryImage, ProductInput, VariantsInput } from "@/services/api/products";
import type { Category, Product } from "@/types/commerce";
import { ProductGalleryField, revokePreviews } from "./ProductGalleryField";
import { ProductVariantsField, draftFromProduct, draftToInput, type VariantsDraft } from "./ProductVariantsField";
import { toast } from "sonner";

const LIMITS = { title: 120, short: 500, long: 5000 } as const;

/** "٧٩٫٩٩" / "۱۷" / "79,99" -> "79.99": admins may type with an Arabic keyboard. */
const toLatinNumber = (v: unknown) =>
  typeof v === "string"
    ? v
        .trim()
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
        .replace(/[٫,]/g, ".")
    : v;

function useProductSchema() {
  const t = useTranslations("products.validation");
  return useMemo(() => {
    const title = z.string().trim().max(LIMITS.title, t("nameTooLong"));
    const short = z.string().trim().max(LIMITS.short, t("shortTooLong"));
    const long = z.string().trim().max(LIMITS.long, t("longTooLong"));
    return z.object({
      name: title.min(1, t("nameRequired")),
      name_ar: title,
      description: short,
      description_ar: short,
      long_description: long,
      long_description_ar: long,
      price: z.preprocess(
        toLatinNumber,
        z.coerce.number().positive(t("pricePositive")).max(1_000_000, t("priceTooHigh")),
      ),
      stock: z.preprocess(toLatinNumber, z.coerce.number().int(t("stockInteger")).min(0, t("stockMin"))),
      sku: z.string().trim().max(64, t("skuTooLong")),
      category_id: z.string().min(1, t("categoryRequired")),
      is_active: z.boolean(),
      is_featured: z.boolean(),
    });
  }, [t]);
}

type FormValues = z.infer<ReturnType<typeof useProductSchema>>;
type TextField = "name" | "description" | "long_description";

const EMPTY: FormValues = {
  name: "",
  name_ar: "",
  description: "",
  description_ar: "",
  long_description: "",
  long_description_ar: "",
  price: 0,
  stock: 0,
  sku: "",
  category_id: "",
  is_active: true,
  is_featured: false,
};

const toGallery = (urls: string[] = []): GalleryImage[] =>
  urls.map((url) => ({ kind: "url", id: url, url }));

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  categories: Category[];
  isPending: boolean;
  onSubmit: (input: ProductInput, gallery: GalleryImage[], variants: VariantsInput | null) => void;
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  isPending,
  onSubmit,
}: ProductFormDialogProps) {
  const locale = useLocale();
  const t = useTranslations();
  const schema = useProductSchema();
  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: EMPTY,
  });
  const { register, control, setValue, formState: { errors } } = form;

  // Gallery is reset each time the dialog opens (adjust state during render, no effect).
  const session = open ? (product?.id ?? "new") : null;
  const [gallerySession, setGallerySession] = useState<string | null>(null);
  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [variants, setVariants] = useState<VariantsDraft>(() => draftFromProduct(null));
  if (session !== gallerySession) {
    setGallerySession(session);
    if (session) {
      setGallery(toGallery(product?.image_urls));
      setVariants(draftFromProduct(product));
    }
  }

  // Free unsaved previews when a session ends (close, switch product, unmount).
  const galleryRef = useRef(gallery);
  useEffect(() => {
    galleryRef.current = gallery;
  }, [gallery]);
  useEffect(() => () => revokePreviews(galleryRef.current), [session]);

  useEffect(() => {
    if (!open) return;
    form.reset(
      product
        ? {
            name: product.name,
            name_ar: product.name_ar ?? "",
            description: product.description ?? "",
            description_ar: product.description_ar ?? "",
            long_description: product.long_description ?? "",
            long_description_ar: product.long_description_ar ?? "",
            price: product.price,
            stock: product.stock,
            sku: product.sku ?? "",
            category_id: product.category_id ?? "",
            is_active: product.is_active,
            is_featured: product.is_featured,
          }
        : { ...EMPTY, category_id: categories[0]?.id ?? "" },
    );
  }, [open, product, categories, form]);

  const isActive = useWatch({ control, name: "is_active" });
  const isFeatured = useWatch({ control, name: "is_featured" });

  const priceText = useWatch({ control, name: "price" });
  const hasOptions = variants.options.length > 0;

  const submit = form.handleSubmit((v) => {
    const orNull = (s: string) => s || null;
    const parsedVariants = draftToInput(variants);
    if (!parsedVariants.ok) {
      toast.error(t(`products.variants.errors.${parsedVariants.error}`));
      return;
    }
    onSubmit(
      {
        name: v.name,
        name_ar: orNull(v.name_ar),
        description: v.description,
        description_ar: orNull(v.description_ar),
        long_description: orNull(v.long_description),
        long_description_ar: orNull(v.long_description_ar),
        price: v.price,
        stock: v.stock,
        sku: v.sku || null,
        category_id: v.category_id || null,
        is_active: v.is_active,
        is_featured: v.is_featured,
      },
      gallery,
      parsedVariants.value,
    );
  });

  const fieldError = (msg?: string) =>
    msg ? <p className="text-destructive text-xs">{msg}</p> : null;

  /** One field in both languages: English (start) | Arabic (end, RTL). */
  const bilingual = (field: TextField, label: string, max: number, opts: { rows?: number; hint?: string }) => (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold">
        {label}
        {field === "name" && <span className="text-destructive ms-0.5">*</span>}
      </Label>
      <div className="grid gap-3 sm:grid-cols-2">
        {(["en", "ar"] as const).map((lang) => {
          const name = (lang === "en" ? field : `${field}_ar`) as keyof FormValues & string;
          const id = `p-${name}`;
          const err = errors[name]?.message as string | undefined;
          const Field = opts.rows ? Textarea : Input;
          return (
            <div key={lang} className="space-y-1">
              <div className="flex items-center justify-between">
                <Label htmlFor={id} className="text-muted-foreground text-xs font-medium">
                  {lang === "en" ? t("products.english") : t("products.arabic")}
                </Label>
                <CharCount control={control} name={name} max={max} />
              </div>
              <Field
                id={id}
                dir={lang === "ar" ? "rtl" : "ltr"}
                lang={lang}
                rows={opts.rows}
                aria-invalid={!!err}
                className={cn(opts.rows && "resize-y", lang === "ar" && "font-[inherit]")}
                {...register(name)}
              />
              {fieldError(err)}
            </div>
          );
        })}
      </div>
      {opts.hint && <p className="text-muted-foreground text-xs">{opts.hint}</p>}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(v) => !isPending && onOpenChange(v)}>
      <DialogContent className="flex max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col gap-0 p-0 sm:max-w-4xl sm:rounded-2xl">
        <DialogHeader className="border-b px-6 pt-6 pb-4">
          <DialogTitle>{product ? t("products.editProduct") : t("products.addProduct")}</DialogTitle>
          <DialogDescription>{t("products.formDescription")}</DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col" noValidate>
          <div className="flex-1 space-y-8 overflow-y-auto px-6 py-5">
            <Section title={t("products.sectionContent")} hint={t("products.fallbackHint")}>
              {bilingual("name", t("products.productName"), LIMITS.title, {})}
              {bilingual("description", t("products.shortDescription"), LIMITS.short, {
                rows: 2,
                hint: t("products.shortDescriptionHint"),
              })}
              {bilingual("long_description", t("products.longDescription"), LIMITS.long, {
                rows: 7,
                hint: t("products.longDescriptionHint"),
              })}
            </Section>

            <Section title={t("products.sectionImages")}>
              <ProductGalleryField value={gallery} onChange={setGallery} disabled={isPending} />
            </Section>

            <Section title={t("products.sectionPricing")}>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="p-price">{t("products.productPrice")}</Label>
                  {/* text + inputMode: type="number" renders digits in the browser's UI language (Arabic-Indic in an Arabic browser). */}
                  <Input id="p-price" dir="ltr" inputMode="decimal" autoComplete="off" {...register("price")} />
                  {fieldError(errors.price?.message)}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-stock">{t("products.stock")}</Label>
                  <Input
                    id="p-stock"
                    dir="ltr"
                    inputMode="numeric"
                    autoComplete="off"
                    readOnly={hasOptions}
                    className={hasOptions ? "bg-muted/50" : undefined}
                    title={hasOptions ? t("products.variants.stockFromVariants") : undefined}
                    {...register("stock")}
                  />
                  {hasOptions && <p className="text-muted-foreground text-xs">{t("products.variants.stockFromVariants")}</p>}
                  {fieldError(errors.stock?.message)}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-cat">{t("products.productCategory")}</Label>
                  <select
                    id="p-cat"
                    {...register("category_id")}
                    className="border-input bg-background h-9 w-full rounded-md border px-3 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {categoryTitle(c, locale)}
                      </option>
                    ))}
                  </select>
                  {fieldError(errors.category_id?.message)}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-sku">{t("products.sku")}</Label>
                  <Input id="p-sku" {...register("sku")} />
                  {fieldError(errors.sku?.message)}
                </div>
              </div>
            </Section>

            <Section title={t("products.variants.title")}>
              <ProductVariantsField
                value={variants}
                onChange={setVariants}
                basePrice={String(priceText ?? "")}
                imageCount={gallery.length}
                disabled={isPending}
              />
            </Section>

            <Section title={t("products.sectionVisibility")}>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={isActive}
                    onCheckedChange={(v) => setValue("is_active", v, { shouldDirty: true })}
                  />
                  {t("products.active")}
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={isFeatured}
                    onCheckedChange={(v) => setValue("is_featured", v, { shouldDirty: true })}
                  />
                  {t("products.featured")}
                </label>
              </div>
            </Section>
          </div>

          <DialogFooter className="bg-background gap-2 border-t px-6 py-4 sm:rounded-b-2xl">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              {isPending ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-2">
        <h3 className="font-display text-xl">{title}</h3>
        {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function CharCount({
  control,
  name,
  max,
}: {
  control: Control<FormValues>;
  name: keyof FormValues;
  max: number;
}) {
  const value = useWatch({ control, name });
  const len = typeof value === "string" ? value.trim().length : 0;
  return (
    <span
      className={cn(
        "text-[11px] tabular-nums",
        len > max ? "text-destructive font-semibold" : len > max * 0.9 ? "text-amber-600" : "text-muted-foreground",
      )}
    >
      {len}/{max}
    </span>
  );
}
