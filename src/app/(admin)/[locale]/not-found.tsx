"use client";

import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const t = useTranslations("errors");
  const router = useRouter();
  const locale = useLocale();

  return (
    <div className="flex items-center justify-center min-h-screen bg-linear-to-br from-background to-muted/50">
      <div className="mx-auto max-w-md text-center space-y-8">
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full" />
              <AlertCircle className="size-20 text-primary relative" />
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-5xl font-bold text-foreground">404</h1>
            <h2 className="text-2xl font-semibold text-foreground">
              {t("notFound")}
            </h2>
            <p className="text-muted-foreground">{t("notFoundDescription")}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button variant="outline" onClick={() => router.back()}>
            {t("goBack")}
          </Button>
          <Button asChild>
            <Link href={`/${locale}`}>{t("goHome")}</Link>
          </Button>
        </div>

        <div className="text-sm text-muted-foreground/60">
          <p>If you think this is a mistake, please contact support.</p>
        </div>
      </div>
    </div>
  );
}
