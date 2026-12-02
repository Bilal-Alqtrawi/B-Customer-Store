"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RouteGuard } from "@/components/auth/RouteGuard";
import { PaymentModeCard } from "@/features/settings/PaymentModeCard";

export default function SettingsPage() {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <RouteGuard permission="settings:view">
      <PageHeader title={t("settings.title")} description={t("settings.subtitle")} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <PaymentModeCard />

        <Card className="surface-premium surface-premium-hover overflow-hidden">
          <CardHeader className="border-b border-border/50 px-6 py-6">
            <CardTitle>{t("settings.support")}</CardTitle>
            <CardDescription>{t("settings.supportDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 px-6 py-6">
            <div className="space-y-2 rounded-3xl bg-muted/60 p-5">
              <p className="text-sm font-semibold text-foreground">{t("settings.needAssistance")}</p>
              <p className="text-sm text-muted-foreground">{t("settings.assistanceDescription")}</p>
            </div>
            <Button asChild className="w-full rounded-xl">
              <Link href={`/${locale}/dashboard/activity`}>{t("settings.reviewAuditLogs")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </RouteGuard>
  );
}
