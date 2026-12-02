"use client";

import { Bell, Mail, Sparkles, Zap } from "lucide-react";
import { useTranslations } from "next-intl";

import { useUserSettingsStore } from "@/store/user-settings-store";
import { NotificationsFeed } from "@/features/dashboard/components/NotificationsFeed";
import { PageHeader } from "@/components/shared/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";

const settings = [
  { key: "emailOrders", icon: Mail },
  { key: "emailMarketing", icon: Sparkles },
  { key: "pushAlerts", icon: Zap },
  { key: "weeklyDigest", icon: Bell },
] as const;

export default function NotificationsPage() {
  const t = useTranslations("notifications");
  const notificationState = useUserSettingsStore((state) => state.notifications);
  const setNotifications = useUserSettingsStore((state) => state.setNotifications);

  return (
    <>
      <PageHeader title={t("title")} description={t("subtitle")} />
      <div className="mb-6">
        <NotificationsFeed />
      </div>
      <Card className="surface-premium surface-premium-hover overflow-hidden">
        <CardHeader className="border-b border-border/50 px-6 py-6">
          <div className="space-y-1">
            <CardTitle>{t("prefsTitle")}</CardTitle>
            {/* Honest: these switches are only remembered in this browser; nothing sends emails yet. */}
            <CardDescription>{t("prefsDescription")}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 px-6 py-6 md:grid-cols-2">
          {settings.map((setting) => {
            const Icon = setting.icon;
            return (
              <div
                key={setting.key}
                className="flex items-center justify-between gap-4 rounded-3xl border border-border/50 bg-muted/60 p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-background shadow-sm">
                    <Icon className="size-5 text-primary" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{t(`prefs.${setting.key}`)}</p>
                    <p className="text-sm text-muted-foreground">{t(`prefs.${setting.key}Hint`)}</p>
                  </div>
                </div>
                <Switch
                  dir="ltr"
                  checked={notificationState[setting.key]}
                  aria-label={t(`prefs.${setting.key}`)}
                  onCheckedChange={(checked) => setNotifications({ [setting.key]: checked })}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>
    </>
  );
}
