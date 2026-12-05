"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import type { StoreSettings } from "@/storefront/lib/store-settings";
import { ImageField, LocalizedField } from "./fields";
import { SaveBar, SettingsLoader, SettingsSection } from "./StoreSettingsView";
import { firstSettingsError, useSaveSiteSettings } from "./use-site-settings";

/** Google-style preview of the home page result. */
function SearchPreview({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-white p-5 text-start dark:bg-zinc-950">
      <p className="truncate text-xs text-emerald-700">{process.env.NEXT_PUBLIC_SITE_URL || "https://your-store.com"}</p>
      <p className="mt-1 truncate text-lg text-[#1a0dab] dark:text-sky-300">{title}</p>
      <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
    </div>
  );
}

function SeoForm({ initial }: { initial: StoreSettings }) {
  const t = useTranslations("store.seo");
  const ts = useTranslations("store");
  const save = useSaveSiteSettings();
  const [seo, setSeo] = useState(initial.seo);

  const onSave = () => {
    // Saves the whole row: the other settings are the ones just loaded.
    const next = { ...initial, seo };
    const bad = firstSettingsError(next);
    if (bad) return toast.error(ts("invalidField", { field: bad }));
    save.mutate(next);
  };

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <SettingsSection title={t("defaults")} description={t("defaultsDescription")}>
          <LocalizedField
            label={t("title")}
            value={seo.title}
            maxLength={70}
            onChange={(v) => setSeo({ ...seo, title: v })}
          />
          <LocalizedField
            label={t("description")}
            value={seo.description}
            multiline
            maxLength={170}
            onChange={(v) => setSeo({ ...seo, description: v })}
          />
          <ImageField label={t("ogImage")} value={seo.ogImage} onChange={(v) => setSeo({ ...seo, ogImage: v })} />
          <p className="text-muted-foreground text-xs">{t("ogImageHint")}</p>
        </SettingsSection>

        <SettingsSection title={t("preview")} description={t("previewDescription")}>
          <SearchPreview title={seo.title.en || t("emptyTitle")} description={seo.description.en || t("emptyDescription")} />
          <div dir="rtl">
            <SearchPreview title={seo.title.ar || t("emptyTitle")} description={seo.description.ar || t("emptyDescription")} />
          </div>
        </SettingsSection>
      </div>
      <SaveBar onSave={onSave} pending={save.isPending} />
    </div>
  );
}

export function SeoView() {
  return <SettingsLoader>{(initial) => <SeoForm initial={initial} />}</SettingsLoader>;
}
