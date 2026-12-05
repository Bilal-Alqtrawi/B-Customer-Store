"use client";

import { useTranslation } from "react-i18next";
import { Link } from "@/storefront/lib/router";
import { useStoreSettings } from "@/storefront/providers/StoreSettingsProvider";
import { pickText } from "@/storefront/lib/store-settings";

/** Text shown above the navbar (Store → Settings → Announcement bar). */
export function useAnnouncement(): { text: string; link: string } | null {
  const { i18n } = useTranslation();
  const { announcement } = useStoreSettings();
  const text = pickText(announcement.text, i18n.language);
  return announcement.enabled && text ? { text, link: announcement.link } : null;
}

/** Height = `--bar-h` (set by Layout). Internal links ("/products") get the locale prefix. */
export default function AnnouncementBar() {
  const bar = useAnnouncement();
  if (!bar) return null;

  const className =
    "bg-gold text-ink flex h-9 items-center justify-center px-4 text-center text-xs font-semibold tracking-[0.12em] truncate";
  if (!bar.link) return <div className={className}>{bar.text}</div>;
  if (bar.link.startsWith("/")) {
    return (
      <Link to={bar.link} className={`${className} hover:underline`}>
        {bar.text}
      </Link>
    );
  }
  return (
    <a href={bar.link} target="_blank" rel="noreferrer" className={`${className} hover:underline`}>
      {bar.text}
    </a>
  );
}
