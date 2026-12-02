"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, BellOff, ShoppingBag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LOW_STOCK_THRESHOLD, useAdminNotifications } from "../api";

/** Live feed: pending orders from the last 7 days + low-stock products. */
export function NotificationsFeed() {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const { data, isLoading, error } = useAdminNotifications();

  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" });
  const when = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  const empty = data && data.newOrders.length === 0 && data.lowStock.length === 0;

  return (
    <Card className="surface-premium overflow-hidden">
      <CardHeader className="border-b border-border/50 px-6 py-6">
        <CardTitle>{t("feedTitle")}</CardTitle>
        <CardDescription>{t("feedDescription", { threshold: LOW_STOCK_THRESHOLD })}</CardDescription>
      </CardHeader>
      <CardContent className="px-6 py-6">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <p className="text-destructive text-sm">{error.message}</p>
        ) : empty ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <BellOff className="text-muted-foreground size-6" aria-hidden />
            <p className="font-medium">{t("noNotifications")}</p>
            <p className="text-muted-foreground text-sm">{t("noNotificationsDescription")}</p>
          </div>
        ) : (
          <ul className="divide-y divide-border/60">
            {data?.newOrders.map((o) => (
              <li key={`o-${o.id}`}>
                <Link
                  href={`/${locale}/dashboard/orders`}
                  className="flex items-center gap-3 py-3 hover:opacity-80"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <ShoppingBag className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {t("newOrder", {
                        id: o.order_number ?? o.id.slice(0, 8),
                        customer: o.customer ?? "—",
                      })}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {when.format(new Date(o.created_at))}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums">
                    {money.format(Number(o.total_amount))}
                  </span>
                </Link>
              </li>
            ))}
            {data?.lowStock.map((p) => (
              <li key={`p-${p.id}`}>
                <Link
                  href={`/${locale}/dashboard/products`}
                  className="flex items-center gap-3 py-3 hover:opacity-80"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
                    <AlertTriangle className="size-4" aria-hidden />
                  </span>
                  <p className="min-w-0 flex-1 truncate text-sm font-medium">
                    {t("lowStock", { name: p.name })}
                  </p>
                  <Badge variant={p.stock === 0 ? "destructive" : "warning"}>
                    {p.stock === 0 ? t("outOfStock") : t("unitsLeft", { count: p.stock })}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/** Number of items in the feed, for the topbar bell. */
export function useNotificationCount(): number {
  const { data } = useAdminNotifications();
  return data ? data.newOrders.length + data.lowStock.length : 0;
}
