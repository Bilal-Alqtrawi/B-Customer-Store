"use client";

import { useState, type CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/commerce";
import {
  growthPercent,
  useDashboardStats,
  useTopProducts,
  type DashboardStats,
  type TopProduct,
} from "../api";
import { useStoreCurrency } from "@/features/store/use-site-settings";

const PERIODS = [7, 30, 90] as const;
type Period = (typeof PERIODS)[number];

const STATUS_ORDER: OrderStatus[] = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
];

const tooltipStyle: CSSProperties = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  fontSize: 13,
};

function useFormatters() {
  const locale = useLocale();
  const storeCurrency = useStoreCurrency();
  return {
    money: new Intl.NumberFormat(locale, { style: "currency", currency: storeCurrency }),
    compactMoney: new Intl.NumberFormat(locale, {
      style: "currency",
      currency: storeCurrency,
      notation: "compact",
    }),
    number: new Intl.NumberFormat(locale),
    shortDate: new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }),
  };
}

export function AnalyticsView() {
  const t = useTranslations("analytics");
  const [days, setDays] = useState<Period>(30);
  const stats = useDashboardStats(days);
  const top = useTopProducts(days, 5);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageHeader title={t("title")} description={t("subtitle")} />
        <div className="flex gap-1 rounded-xl bg-muted/60 p-1" role="group">
          {PERIODS.map((p) => (
            <Button
              key={p}
              type="button"
              size="sm"
              variant={p === days ? "default" : "ghost"}
              className="rounded-lg"
              onClick={() => setDays(p)}
              aria-pressed={p === days}
            >
              {t("lastDays", { days: p })}
            </Button>
          ))}
        </div>
      </div>

      {stats.error ? (
        <p className="text-destructive py-12 text-center">{stats.error.message}</p>
      ) : !stats.data ? (
        <AnalyticsSkeleton />
      ) : (
        <>
          <KpiGrid stats={stats.data} />
          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <RevenueChart stats={stats.data} />
            <StatusBreakdown stats={stats.data} />
          </div>
          <TopProductsCard products={top.data} loading={top.isLoading} />
        </>
      )}
    </div>
  );
}

function KpiGrid({ stats }: { stats: DashboardStats }) {
  const t = useTranslations("analytics");
  const f = useFormatters();
  const revenueGrowth = growthPercent(stats.totalRevenue, stats.prevRevenue);
  const ordersGrowth = growthPercent(stats.periodOrders, stats.prevOrders);

  const items = [
    { label: t("kpi.revenue"), value: f.money.format(stats.totalRevenue), growth: revenueGrowth },
    { label: t("kpi.orders"), value: f.number.format(stats.periodOrders), growth: ordersGrowth },
    { label: t("kpi.avgOrderValue"), value: f.money.format(stats.avgOrderValue), growth: null },
    { label: t("kpi.customers"), value: f.number.format(stats.totalCustomers), growth: null },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="surface-premium">
          <CardContent className="space-y-1 py-6">
            <p className="text-muted-foreground text-sm font-medium">{item.label}</p>
            <p className="text-2xl font-semibold tracking-tight tabular-nums">
              {item.value}
            </p>
            {item.growth !== null && (
              <p
                className={cn(
                  "text-xs font-medium tabular-nums",
                  item.growth >= 0 ? "text-emerald-600" : "text-destructive",
                )}
              >
                {`${item.growth >= 0 ? "+" : ""}${item.growth.toFixed(1)}% `}
                <span className="text-muted-foreground font-normal">
                  {t("vsPrevious")}
                </span>
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RevenueChart({ stats }: { stats: DashboardStats }) {
  const t = useTranslations("analytics");
  const f = useFormatters();
  const toDate = (d: string) => new Date(`${d}T00:00:00`);

  return (
    <Card className="border-border/60 shadow-md">
      <CardHeader className="border-b border-border/40 pb-4">
        <CardTitle className="text-2xl">{t("revenueAndOrders")}</CardTitle>
        <CardDescription>{t("lastDays", { days: stats.days })}</CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="h-[300px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={stats.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/60" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                tickFormatter={(d) => f.shortDate.format(toDate(d))}
              />
              <YAxis
                yAxisId="revenue"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => f.compactMoney.format(Number(v))}
              />
              <YAxis
                yAxisId="orders"
                orientation="right"
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelFormatter={(d) => f.shortDate.format(toDate(String(d)))}
                formatter={(value, name) =>
                  name === "revenue"
                    ? [f.money.format(Number(value)), t("kpi.revenue")]
                    : [f.number.format(Number(value)), t("kpi.orders")]
                }
              />
              <Bar
                yAxisId="orders"
                dataKey="orders"
                fill="var(--chart-2)"
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
              <Line
                yAxisId="revenue"
                type="monotone"
                dataKey="revenue"
                stroke="var(--chart-1)"
                strokeWidth={2.5}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBreakdown({ stats }: { stats: DashboardStats }) {
  const t = useTranslations();
  const f = useFormatters();
  const total = Object.values(stats.statusBreakdown).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <Card className="border-border/60 shadow-md">
      <CardHeader className="border-b border-border/40 pb-4">
        <CardTitle className="text-2xl">{t("analytics.ordersByStatus")}</CardTitle>
        <CardDescription>{t("analytics.lastDays", { days: stats.days })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 pt-6">
        {total === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            {t("analytics.noData")}
          </p>
        ) : (
          STATUS_ORDER.filter((s) => stats.statusBreakdown[s]).map((status) => {
            const count = stats.statusBreakdown[status] ?? 0;
            const pct = (count / total) * 100;
            return (
              <div key={status} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{t(`orders.status.${status}`)}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {f.number.format(count)} · {pct.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

function TopProductsCard({
  products,
  loading,
}: {
  products: TopProduct[] | undefined;
  loading: boolean;
}) {
  const t = useTranslations();
  const f = useFormatters();

  return (
    <Card className="border-border/60 shadow-md">
      <CardHeader className="border-b border-border/40 pb-4">
        <CardTitle className="text-2xl">{t("analytics.topProducts")}</CardTitle>
        <CardDescription>{t("analytics.topProductsHint")}</CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        {loading ? (
          <Skeleton className="h-40 w-full rounded-lg" />
        ) : !products?.length ? (
          <p className="text-muted-foreground py-8 text-center text-sm">
            {t("analytics.noData")}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border/50">
            <table className="w-full min-w-[480px] text-start text-sm">
              <thead>
                <tr className="bg-muted/40 border-b border-border/60 text-muted-foreground text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-start font-semibold">{t("common.product")}</th>
                  <th className="px-4 py-3 text-end font-semibold">{t("analytics.unitsSold")}</th>
                  <th className="px-4 py-3 text-end font-semibold">{t("analytics.kpi.revenue")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {products.map((p) => (
                  <tr key={p.product_id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.image_url}
                            alt=""
                            className="size-9 rounded-md object-cover"
                          />
                        ) : (
                          <div className="size-9 rounded-md bg-muted" />
                        )}
                        <span className="font-medium">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-end tabular-nums">{f.number.format(p.units)}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{f.money.format(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Skeleton className="h-[380px] rounded-xl" />
        <Skeleton className="h-[380px] rounded-xl" />
      </div>
    </div>
  );
}
