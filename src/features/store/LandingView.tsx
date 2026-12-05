"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { getLandingSectionsAdmin, saveLandingSections } from "@/services/api/store-content";
import { LANDING_FIELDS, type LandingField, type LandingSection } from "@/storefront/lib/landing";
import storeEn from "@/storefront/i18n/locales/en.json";
import storeAr from "@/storefront/i18n/locales/ar.json";
import { cn } from "@/lib/utils";
import { ImageField, LocalizedField } from "./fields";
import { SaveBar } from "./StoreSettingsView";

const KEY = ["admin", "landing-sections"];

/** The text the store shows today for an i18n key (used as placeholder). */
function defaultText(lang: "en" | "ar", field: LandingField): string {
  if (field.fallback !== undefined) return field.fallback;
  let node: unknown = lang === "ar" ? storeAr : storeEn;
  for (const part of field.key.split(".")) node = (node as Record<string, unknown> | undefined)?.[part];
  if (Array.isArray(node)) return node.join("\n");
  return typeof node === "string" ? node : "";
}

/** "home.features.shipping.title" → "features · shipping · title" */
function fieldLabel(key: string): string {
  return key
    .replace(/^(home|hero|image)\./, "")
    .split(".")
    .map((p) => p.replace(/([A-Z])/g, " $1").toLowerCase())
    .join(" · ");
}

function SectionEditor({
  section,
  onChange,
}: {
  section: LandingSection;
  onChange: (s: LandingSection) => void;
}) {
  const t = useTranslations("store.landing");

  return (
    <div className="grid gap-6 border-t border-border/50 px-6 py-6">
      {LANDING_FIELDS[section.key].map((field) => {
        if (field.kind === "image") {
          // Images are the same in both languages: stored under "en", copied to "ar".
          return (
            <ImageField
              key={field.key}
              label={fieldLabel(field.key)}
              value={section.content.en[field.key] ?? ""}
              fallback={field.fallback || undefined}
              onChange={(url) =>
                onChange({
                  ...section,
                  content: {
                    en: { ...section.content.en, [field.key]: url },
                    ar: { ...section.content.ar, [field.key]: url },
                  },
                })
              }
            />
          );
        }
        return (
          <LocalizedField
            key={field.key}
            label={field.kind === "lines" ? `${fieldLabel(field.key)} (${t("onePerLine")})` : fieldLabel(field.key)}
            multiline={field.kind !== "text"}
            maxLength={field.kind === "text" ? 200 : 2000}
            value={{ en: section.content.en[field.key] ?? "", ar: section.content.ar[field.key] ?? "" }}
            placeholder={{ en: defaultText("en", field), ar: defaultText("ar", field) }}
            onChange={(v) => {
              onChange({
                ...section,
                content: {
                  en: { ...section.content.en, [field.key]: v.en },
                  ar: { ...section.content.ar, [field.key]: v.ar },
                },
              });
            }}
          />
        );
      })}
    </div>
  );
}

function LandingForm({ initial }: { initial: LandingSection[] }) {
  const t = useTranslations("store.landing");
  const ts = useTranslations("store");
  const qc = useQueryClient();
  const [sections, setSections] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: () => saveLandingSections(sections),
    onSuccess: (next) => {
      qc.setQueryData(KEY, next);
      toast.success(ts("saved"));
    },
    onError: () => toast.error(ts("saveFailed")),
  });

  const update = (i: number, s: LandingSection) => setSections((all) => all.map((x, j) => (j === i ? s : x)));
  const move = (i: number, dir: -1 | 1) =>
    setSections((all) => {
      const j = i + dir;
      if (j < 0 || j >= all.length) return all;
      const next = [...all];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="space-y-4">
      {sections.map((s, i) => {
        const edited = Object.values(s.content.en).some(Boolean) || Object.values(s.content.ar).some(Boolean);
        const isOpen = open === s.key;
        return (
          <Card key={s.key} className={cn("surface-premium overflow-hidden", !s.enabled && "opacity-60")}>
            <div className="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
              <div className="flex flex-col">
                <Button variant="ghost" size="icon" className="size-7" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t("moveUp")}>
                  <ArrowUp className="size-4" />
                </Button>
                <Button variant="ghost" size="icon" className="size-7" disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label={t("moveDown")}>
                  <ArrowDown className="size-4" />
                </Button>
              </div>
              <span className="font-display text-gold w-8 text-2xl">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <p className="text-lg font-semibold">{t(`sections.${s.key}`)}</p>
                <p className="text-muted-foreground text-sm">{t(`hints.${s.key}`)}</p>
              </div>
              {edited && <Badge variant="secondary">{t("customized")}</Badge>}
              <div className="flex items-center gap-2">
                <Label htmlFor={`sec-${s.key}`} className="text-sm">
                  {s.enabled ? t("visible") : t("hidden")}
                </Label>
                <Switch id={`sec-${s.key}`} checked={s.enabled} onCheckedChange={(v) => update(i, { ...s, enabled: v })} />
              </div>
              <Button variant="outline" size="sm" onClick={() => setOpen(isOpen ? null : s.key)} aria-expanded={isOpen}>
                {t("edit")}
                <ChevronDown className={cn("size-4 transition-transform", isOpen && "rotate-180")} />
              </Button>
            </div>
            {isOpen && <SectionEditor section={s} onChange={(next) => update(i, next)} />}
          </Card>
        );
      })}
      <SaveBar onSave={() => save.mutate()} pending={save.isPending} />
    </div>
  );
}

export function LandingView({ locale }: { locale: string }) {
  const t = useTranslations("store.landing");
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: KEY, queryFn: getLandingSectionsAdmin });
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground max-w-2xl text-sm">{t("intro")}</p>
        <Button asChild variant="outline" size="sm">
          <a href={`/${locale === "ar" ? "ar" : "en"}`} target="_blank" rel="noreferrer">
            <ExternalLink className="size-4" />
            {t("viewStore")}
          </a>
        </Button>
      </div>
      {isLoading ? (
        <Skeleton className="h-96 w-full rounded-3xl" />
      ) : isError || !data ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <LandingForm initial={data} />
      )}
    </div>
  );
}
