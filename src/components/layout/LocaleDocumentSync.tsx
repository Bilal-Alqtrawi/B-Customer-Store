"use client";

import { useEffect } from "react";

/**
 * Keeps <html lang/dir> in step with the URL locale. The admin root layout sets them on the
 * server, but switching language is a client navigation that does not re-render that layout.
 * With <html> always right, the Arabic CSS can use `html[lang="ar"]` instead of the much
 * slower `:root:has([dir="rtl"][lang="ar"])`.
 */
export function LocaleDocumentSync({ lang, dir }: { lang: string; dir: "ltr" | "rtl" }) {
  useEffect(() => {
    const html = document.documentElement;
    if (html.lang !== lang) html.lang = lang;
    if (html.dir !== dir) html.dir = dir;
  }, [lang, dir]);
  return null;
}
