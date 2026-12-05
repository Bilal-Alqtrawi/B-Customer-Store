"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Overrides } from "@/storefront/lib/landing";

const Ctx = createContext<Overrides>({});

/** Wraps one home section with the text/image overrides saved in the dashboard. */
export function SectionContent({ overrides, children }: { overrides: Overrides; children: ReactNode }) {
  return <Ctx.Provider value={overrides}>{children}</Ctx.Provider>;
}

/**
 * Drop-in for `useTranslation().t` inside home sections: dashboard text first, then
 * `fallback` (for keys with no i18n entry: images, names), then the locale JSON.
 */
export function useSectionT() {
  const { t } = useTranslation();
  const overrides = useContext(Ctx);
  return useCallback(
    (key: string, fallback?: string): string => {
      const own = overrides[key];
      if (own) return own;
      return fallback ?? t(key);
    },
    [overrides, t],
  );
}
