"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Globe2 } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Español" },
  { value: "fr", label: "Français" },
  { value: "de", label: "Deutsch" },
  { value: "ar", label: "العربية" },
] as const;

export function LanguageSelector() {
  const tTop = useTranslations("topbar");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const locale = useLocale();
  const localePattern = useMemo(
    () => new RegExp(`^/(${LANGUAGES.map((l) => l.value).join("|")})(?=/|$)`),
    [],
  );

  const handleSelect = (newLocale: string) => {
    if (newLocale === locale) {
      return;
    }

    const currentPath = pathname || "/";
    const pathWithoutLocale = currentPath.replace(localePattern, "") || "/";
    const normalizedPath =
      pathWithoutLocale === "/" ? "" : pathWithoutLocale.startsWith("/")
        ? pathWithoutLocale
        : `/${pathWithoutLocale}`;

    const query = searchParams?.toString() ?? "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const targetPath = `/${newLocale}${normalizedPath}${query ? `?${query}` : ""}${hash}`;

    router.replace(targetPath);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 rounded-xl text-muted-foreground hover:bg-muted/80 hover:text-foreground"
          aria-label={tTop("changeLanguage")}
        >
          <Globe2 className="size-4.5" aria-hidden />
          <span className="sr-only">Change language</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40 rounded-xl p-1">
        {LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.value}
            className="cursor-pointer rounded-lg"
            onClick={() => handleSelect(lang.value)}
            data-active={lang.value === locale}
          >
            {lang.label}
            {lang.value === locale && (
              <span className="ml-auto text-xs">✓</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
