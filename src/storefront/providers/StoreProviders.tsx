"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import StoreToaster from "@/storefront/ui/StoreToaster";
import { createStoreI18n } from "@/storefront/lib/store-i18n";
import type { DeliveryZone, StoreSettings } from "@/storefront/lib/store-settings";
import { StoreSettingsProvider } from "./StoreSettingsProvider";

export default function StoreProviders({
  locale,
  settings,
  zones,
  children,
}: {
  locale: string;
  settings: StoreSettings;
  zones: DeliveryZone[];
  children: ReactNode;
}) {
  const [i18n] = useState(() => createStoreI18n(locale));
  if (i18n.language !== (locale === "ar" ? "ar" : "en")) {
    i18n.changeLanguage(locale === "ar" ? "ar" : "en");
  }
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60 * 1000, retry: 1 } },
      }),
  );

  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <StoreSettingsProvider settings={settings} zones={zones}>{children}</StoreSettingsProvider>
        <StoreToaster rtl={locale === "ar"} />
      </QueryClientProvider>
    </I18nextProvider>
  );
}
