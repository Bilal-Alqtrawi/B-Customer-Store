"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, isAllowedImage, uploadImage } from "@/services/api/storage";
import type { Localized } from "@/storefront/lib/store-settings";
import { cn } from "@/lib/utils";

/** Label + English and Arabic inputs side by side (Arabic typed RTL). */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline = false,
  placeholder,
  maxLength = 500,
}: {
  label: string;
  value: Localized;
  onChange: (next: Localized) => void;
  multiline?: boolean;
  placeholder?: Partial<Localized>;
  maxLength?: number;
}) {
  const t = useTranslations("store");
  const Field = multiline ? Textarea : Input;
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="grid gap-3 md:grid-cols-2">
        {(["en", "ar"] as const).map((lang) => (
          <div key={lang} className="space-y-1">
            <span className="text-muted-foreground text-[11px] font-semibold tracking-[0.2em] uppercase">
              {t(lang === "en" ? "english" : "arabic")}
            </span>
            <Field
              dir={lang === "ar" ? "rtl" : "ltr"}
              lang={lang}
              value={value[lang]}
              maxLength={maxLength}
              placeholder={placeholder?.[lang]}
              rows={multiline ? 3 : undefined}
              onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Image preview + upload to the public `site` bucket + remove. Value = public URL or "". */
export function ImageField({
  label,
  value,
  onChange,
  fallback,
  className,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  /** Shown (dimmed) when empty: what the store uses by default. */
  fallback?: string;
  className?: string;
}) {
  const t = useTranslations("store");
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const shown = value || fallback;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    if (!isAllowedImage(file) || file.size > MAX_IMAGE_BYTES) {
      toast.error(t("imageInvalid"));
      return;
    }
    setBusy(true);
    try {
      onChange(await uploadImage("site", file));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <div className="flex items-center gap-4">
        <div className="bg-muted/60 border-border/60 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className={cn("size-full object-cover", !value && "opacity-40")} />
          ) : (
            <ImagePlus className="text-muted-foreground size-6" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            hidden
            accept={IMAGE_MIME_TYPES.join(",")}
            onChange={(e) => pick(e.target.files?.[0])}
          />
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
            {value ? t("replaceImage") : t("uploadImage")}
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
              <Trash2 className="size-4" />
              {fallback !== undefined ? t("useDefault") : t("removeImage")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Plain labelled input. */
export function TextField({
  label,
  hint,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { label: string; hint?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <Input {...props} />
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}
