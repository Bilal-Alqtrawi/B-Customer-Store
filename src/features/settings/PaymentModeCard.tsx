"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FlaskConical } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { getAppSettings, setMockPayments } from "@/services/api/settings";
import { TEST_CARDS } from "@/storefront/lib/mock-gateway";
import { cn } from "@/lib/utils";

const KEY = ["admin", "app-settings"];

/** Turns the store's mock (test-mode) payment gateway on or off and lists the test cards. */
export function PaymentModeCard() {
  const t = useTranslations("payments");
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: KEY, queryFn: getAppSettings });
  const enabled = data?.mock_payments_enabled ?? false;

  const mutation = useMutation({
    mutationFn: setMockPayments,
    onSuccess: (next) => {
      qc.setQueryData(KEY, next);
      toast.success(next.mock_payments_enabled ? t("enabledToast") : t("disabledToast"));
    },
    onError: () => toast.error(t("saveFailed")),
  });

  return (
    <Card className="surface-premium overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FlaskConical className="size-5" />
            </span>
            <div>
              <CardTitle>{t("title")}</CardTitle>
              <CardDescription className="mt-1">{t("description")}</CardDescription>
            </div>
          </div>
          <Switch
            checked={enabled}
            disabled={isLoading || isError || mutation.isPending}
            onCheckedChange={(v) => mutation.mutate(v)}
            aria-label={t("toggle")}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4 px-6 py-6">
        {isError ? (
          <p className="text-sm text-destructive">{t("missingMigration")}</p>
        ) : (
          <div
            className={cn(
              "rounded-2xl border px-4 py-3 text-sm",
              enabled
                ? "border-amber-300/60 bg-amber-50 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"
                : "border-border/60 bg-muted/50 text-muted-foreground",
            )}
          >
            <p className="font-semibold">{enabled ? t("onTitle") : t("offTitle")}</p>
            <p className="mt-0.5 text-xs opacity-80">{enabled ? t("onText") : t("offText")}</p>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            {t("testCards")}
          </p>
          <ul className="divide-y divide-border/60 rounded-2xl border border-border/60">
            {TEST_CARDS.map((card) => (
              <li key={card.number} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="font-mono text-xs tracking-wider" dir="ltr">
                  {card.number}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    card.outcome === "success"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                      : card.outcome === "requires_3ds"
                        ? "bg-primary/10 text-primary"
                        : "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
                  )}
                >
                  {t(`outcomes.${card.outcome}`)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">{t("cardsHint")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
