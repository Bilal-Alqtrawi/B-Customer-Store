"use client";

import { useTranslation } from "react-i18next";
import Logo from "./Logo";
import { cn } from "@/storefront/lib/cn";
import { useStoreSettings } from "@/storefront/providers/StoreSettingsProvider";
import { pickText } from "@/storefront/lib/store-settings";

/**
 * Store logo from the dashboard (Store → Settings): uploaded image, else the store name as a
 * wordmark, else the built-in B·Customer lockup.
 */
export default function StoreLogo({ onDark = false }: { onDark?: boolean }) {
  const { i18n } = useTranslation();
  const { logoUrl, name } = useStoreSettings();
  const label = pickText(name, i18n.language, name.en);

  if (logoUrl) {
    return (
      // Plain <img>: any size/format the merchant uploads, no next/image host config needed.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt={label || "Logo"} className="h-10 w-auto max-w-[11rem] object-contain" />
    );
  }
  if (label) {
    return (
      <span
        className={cn(
          "font-display text-[1.45rem] leading-none font-semibold tracking-[0.12em] uppercase",
          onDark ? "text-ivory" : "text-foreground",
        )}
      >
        {label}
      </span>
    );
  }
  return <Logo onDark={onDark} />;
}
