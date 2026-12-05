"use client";

import { useLocale, useTranslations } from "next-intl";
import { PageHeader } from "@/components/shared/page-header";
import { RouteGuard } from "@/components/auth/RouteGuard";
import { LandingView } from "./LandingView";
import { PagesView } from "./PagesView";
import { StoreSettingsView } from "./StoreSettingsView";
import { SeoView } from "./SeoView";
import { DeliveryZonesView } from "./DeliveryZonesView";

export type StoreView = "landing" | "pages" | "settings" | "seo" | "delivery";

/** Shell for the four Store pages (sidebar group "Store"). */
export function StoreAdminPage({ view }: { view: StoreView }) {
  const t = useTranslations("store");
  const locale = useLocale();
  return (
    <RouteGuard permission="store:view">
      <PageHeader eyebrow={t("eyebrow")} title={t(`${view}.pageTitle`)} description={t(`${view}.pageDescription`)} />
      <div className="mt-6">
        {view === "landing" && <LandingView locale={locale} />}
        {view === "pages" && <PagesView locale={locale} />}
        {view === "settings" && <StoreSettingsView />}
        {view === "seo" && <SeoView />}
        {view === "delivery" && <DeliveryZonesView />}
      </div>
    </RouteGuard>
  );
}
