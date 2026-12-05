"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ExternalLink, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorState } from "@/components/shared/error-state";
import {
  getStorePagesAdmin,
  resetStorePage,
  saveStorePage,
  type StorePageRow,
} from "@/services/api/store-content";
import { INFO_PAGES, type InfoSlug } from "@/storefront/lib/site";
import { pageToMarkdown, parsePageMarkdown, toBlocks } from "@/storefront/lib/markdown-page";
import storeEn from "@/storefront/i18n/locales/en.json";
import storeAr from "@/storefront/i18n/locales/ar.json";
import { LocalizedField } from "./fields";
import { SaveBar, SettingsSection } from "./StoreSettingsView";

const KEY = ["admin", "store-pages"];

type BuiltIn = { title: string; intro: string; sections: { title: string; body: string }[] };

/** Built-in text (store locale JSON) as an editable starting point. */
function builtInRow(slug: InfoSlug): StorePageRow {
  const en = storeEn.pages[slug] as BuiltIn;
  const ar = storeAr.pages[slug] as BuiltIn;
  return {
    slug,
    title_en: en.title,
    title_ar: ar.title,
    body_en: pageToMarkdown(en),
    body_ar: pageToMarkdown(ar),
    published: false,
  };
}

function Preview({ title, body, dir }: { title: string; body: string; dir: "ltr" | "rtl" }) {
  const page = parsePageMarkdown(body);
  return (
    <article dir={dir} className="max-h-[34rem] space-y-4 overflow-y-auto rounded-2xl border border-border/60 bg-muted/30 p-5">
      <h2 className="text-3xl font-medium">{title}</h2>
      {toBlocks(page.intro).map((b, i) => (
        <Block key={i} block={b} />
      ))}
      {page.sections.map((s, i) => (
        <section key={i} className="space-y-2 border-t border-border/50 pt-4">
          <h3 className="text-xl font-semibold">{s.title}</h3>
          {toBlocks(s.body).map((b, j) => (
            <Block key={j} block={b} />
          ))}
        </section>
      ))}
    </article>
  );
}

function Block({ block }: { block: ReturnType<typeof toBlocks>[number] }) {
  if (block.type === "p") return <p className="text-muted-foreground text-sm leading-relaxed">{block.text}</p>;
  return (
    <ul className="text-muted-foreground list-disc space-y-1 ps-5 text-sm">
      {block.items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function PageEditor({ slug, saved, locale }: { slug: InfoSlug; saved?: StorePageRow; locale: string }) {
  const t = useTranslations("store.pages");
  const ts = useTranslations("store");
  const qc = useQueryClient();
  const [row, setRow] = useState<StorePageRow>(saved ?? builtInRow(slug));
  const [lang, setLang] = useState<"en" | "ar">(locale === "ar" ? "ar" : "en");

  const done = () => qc.invalidateQueries({ queryKey: KEY });
  const save = useMutation({
    mutationFn: () => saveStorePage(row),
    onSuccess: (next) => {
      setRow(next);
      done();
      toast.success(next.published ? t("publishedToast") : t("draftToast"));
    },
    onError: () => toast.error(ts("saveFailed")),
  });
  const reset = useMutation({
    mutationFn: () => resetStorePage(slug),
    onSuccess: () => {
      setRow(builtInRow(slug));
      done();
      toast.success(t("resetToast"));
    },
    onError: () => toast.error(ts("saveFailed")),
  });

  const body = lang === "ar" ? row.body_ar : row.body_en;
  const title = lang === "ar" ? row.title_ar : row.title_en;

  return (
    <div className="space-y-6">
      <SettingsSection title={t(`names.${slug}`)} description={t("help")}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Switch id={`pub-${slug}`} checked={row.published} onCheckedChange={(v) => setRow({ ...row, published: v })} />
            <Label htmlFor={`pub-${slug}`}>{t("published")}</Label>
            <Badge variant={saved?.published ? "default" : "secondary"}>
              {saved ? (saved.published ? t("live") : t("draft")) : t("builtIn")}
            </Badge>
          </div>
          <div className="flex gap-2">
            {saved && (
              <Button variant="ghost" size="sm" disabled={reset.isPending} onClick={() => reset.mutate()}>
                <RotateCcw className="size-4" />
                {t("reset")}
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <a href={`/${lang}/${slug}`} target="_blank" rel="noreferrer">
                <ExternalLink className="size-4" />
                {t("open")}
              </a>
            </Button>
          </div>
        </div>

        <LocalizedField
          label={t("title")}
          value={{ en: row.title_en, ar: row.title_ar }}
          maxLength={200}
          onChange={(v) => setRow({ ...row, title_en: v.en, title_ar: v.ar })}
        />

        <Tabs value={lang} onValueChange={(v) => setLang(v as "en" | "ar")}>
          <TabsList>
            <TabsTrigger value="en">{ts("english")}</TabsTrigger>
            <TabsTrigger value="ar">{ts("arabic")}</TabsTrigger>
          </TabsList>
          <TabsContent value={lang} className="mt-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("body")}</Label>
                <Textarea
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  lang={lang}
                  rows={22}
                  maxLength={50000}
                  className="font-mono text-sm"
                  value={body}
                  onChange={(e) =>
                    setRow(lang === "ar" ? { ...row, body_ar: e.target.value } : { ...row, body_en: e.target.value })
                  }
                />
                <p className="text-muted-foreground text-xs">{t("syntax")}</p>
              </div>
              <div className="space-y-2">
                <Label>{t("preview")}</Label>
                <Preview title={title} body={body} dir={lang === "ar" ? "rtl" : "ltr"} />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </SettingsSection>
      <SaveBar onSave={() => save.mutate()} pending={save.isPending} />
    </div>
  );
}

export function PagesView({ locale }: { locale: string }) {
  const t = useTranslations("store.pages");
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: KEY, queryFn: getStorePagesAdmin });
  if (isLoading) return <Skeleton className="h-96 w-full rounded-3xl" />;
  if (isError || !data) return <ErrorState onRetry={() => refetch()} />;

  return (
    <Tabs defaultValue="contact" className="space-y-6">
      <TabsList className="flex h-auto flex-wrap">
        {INFO_PAGES.map((slug) => (
          <TabsTrigger key={slug} value={slug} className="gap-2">
            {t(`names.${slug}`)}
            {data[slug]?.published && <span className="bg-gold size-1.5 rounded-full" />}
          </TabsTrigger>
        ))}
      </TabsList>
      {INFO_PAGES.map((slug) => (
        <TabsContent key={slug} value={slug}>
          <PageEditor key={data[slug]?.updated_at ?? "builtin"} slug={slug} saved={data[slug]} locale={locale} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
