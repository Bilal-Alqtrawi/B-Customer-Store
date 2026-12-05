"use client";

import {
  type ComponentType,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  DollarSign,
  Inbox,
  Package,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { cn } from "@/lib/utils";
import { useStoreCurrency } from "@/features/store/use-site-settings";
import {
  growthPercent,
  useDashboardStats,
  type RecentOrder,
} from "../api";
import type { OrderStatus } from "@/types/commerce";

function statusVariant(
  status: OrderStatus,
): React.ComponentProps<typeof Badge>["variant"] {
  switch (status) {
    case "delivered":
    case "completed":
      return "success";
    case "cancelled":
    case "refunded":
      return "destructive";
    case "shipped":
      return "secondary";
    case "processing":
      return "warning";
    case "pending":
    default:
      return "muted";
  }
}

const tooltipContentStyle: CSSProperties = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  fontSize: 13,
  boxShadow: "0 8px 24px -4px rgb(0 0 0 / 0.12)",
};

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-9 w-48 rounded-lg" />
        <Skeleton className="h-4 w-72 max-w-full rounded-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="surface-premium">
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-28 rounded-md" />
            </CardHeader>
            <CardContent className="space-y-2 pt-0">
              <Skeleton className="h-8 w-36 rounded-lg" />
              <Skeleton className="h-3 w-24 rounded-md" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i} className="border-border/60 shadow-md">
            <CardHeader>
              <Skeleton className="h-5 w-40 rounded-md" />
              <Skeleton className="h-3 w-56 rounded-md" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[280px] w-full rounded-xl" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="border-border/60 shadow-md">
        <CardHeader>
          <Skeleton className="h-5 w-36 rounded-md" />
          <Skeleton className="h-3 w-52 rounded-md" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function RecentOrdersTable({ orders }: { orders: RecentOrder[] }) {
  const t = useTranslations();
  const locale = useLocale();
  const storeCurrency = useStoreCurrency();
  const currencyFull = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: storeCurrency,
    minimumFractionDigits: 2,
  });
  const dateTime = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
        <div className="bg-muted/60 flex size-14 items-center justify-center rounded-2xl shadow-inner">
          <Inbox className="text-muted-foreground size-7" aria-hidden />
        </div>
        <div className="max-w-sm space-y-1">
          <p className="text-foreground text-base font-semibold">
            {t("dashboard.noRecentOrders")}
          </p>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {t("dashboard.recentOrdersDescription")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border/50">
      <table className="w-full min-w-[560px] text-start text-sm">
        <thead>
          <tr className="bg-muted/40 border-b border-border/60">
            <th className="text-muted-foreground px-4 py-3 text-xs font-semibold uppercase tracking-wider">
              {t("common.customer")}
            </th>
            <th className="text-muted-foreground px-4 py-3 text-xs font-semibold uppercase tracking-wider">
              {t("common.price")}
            </th>
            <th className="text-muted-foreground px-4 py-3 text-xs font-semibold uppercase tracking-wider">
              {t("common.status")}
            </th>
            <th className="text-muted-foreground px-4 py-3 text-xs font-semibold uppercase tracking-wider">
              {t("common.date")}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {orders.map((row) => (
            <tr
              key={row.id}
              className="hover:bg-muted/30 transition-colors duration-150"
            >
              <td className="px-4 py-3.5 font-medium">
                {row.customer ?? t("dashboard.unknownCustomer")}
              </td>
              <td className="text-muted-foreground px-4 py-3.5 tabular-nums">
                {currencyFull.format(row.amount)}
              </td>
              <td className="px-4 py-3.5">
                <Badge
                  variant={statusVariant(row.status)}
                  className="capitalize"
                >
                  {t(`orders.status.${row.status}`)}
                </Badge>
              </td>
              <td className="text-muted-foreground px-4 py-3.5 tabular-nums">
                {dateTime.format(new Date(row.date))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DashboardOverview() {
  const { data: stats, isLoading, error } = useDashboardStats(30);
  const storeCurrency = useStoreCurrency();
  const t = useTranslations();
  const locale = useLocale();
  const currency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: storeCurrency,
    maximumFractionDigits: 0,
  });
  const currencyFull = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: storeCurrency,
    minimumFractionDigits: 2,
  });

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (error || !stats) {
    return (
      <div className="mx-auto w-full max-w-7xl space-y-8">
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <p className="text-destructive text-lg font-medium">
              {t("dashboard.loadError")}
            </p>
            <p className="text-muted-foreground mt-2">{error?.message}</p>
          </div>
        </div>
      </div>
    );
  }

  const growth = growthPercent(stats.totalRevenue, stats.prevRevenue);
  const dayLabel = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const shortDate = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  });
  const compactCurrency = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: storeCurrency,
    notation: "compact",
  });
  const ordersPerDay = stats.series.slice(-7).map((p) => ({
    day: dayLabel.format(new Date(`${p.date}T00:00:00`)),
    orders: p.orders,
  }));

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <PageHeader title={t("dashboard.title")} description={t("dashboard.subtitle")} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("dashboard.stats.totalRevenue")}
          value={currency.format(stats.totalRevenue)}
          hint={t("dashboard.hints.last30Days")}
          icon={DollarSign}
          featured
          trailing={
            growth === null ? null : (
              <Badge
                variant={growth >= 0 ? "success" : "destructive"}
                className="gap-1 tabular-nums"
              >
                {growth >= 0 ? (
                  <TrendingUp className="size-3" aria-hidden />
                ) : (
                  <TrendingDown className="size-3" aria-hidden />
                )}
                {`${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%`}
              </Badge>
            )
          }
        />
        <StatCard
          title={t("dashboard.stats.totalOrders")}
          value={stats.totalOrders.toLocaleString(locale)}
          hint={t("dashboard.hints.includingRefunds")}
          icon={ShoppingCart}
        />
        <StatCard
          title={t("dashboard.stats.totalCustomers")}
          value={stats.totalCustomers.toLocaleString(locale)}
          hint={t("dashboard.hints.activeAccounts")}
          icon={Users}
        />
        <StatCard
          title={t("dashboard.stats.totalProducts")}
          value={stats.totalProducts.toLocaleString(locale)}
          hint={t("dashboard.hints.activeProducts")}
          icon={Package}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60 shadow-md transition-shadow hover:shadow-lg">
          <CardHeader className="border-b border-border/40 pb-4">
            <CardTitle className="text-2xl">
              {t("dashboard.charts.salesOverTime")}
            </CardTitle>
            <CardDescription>
              {t("dashboard.hints.weeklyRevenueTrend")}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={stats.series}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border/60"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={24}
                    tickFormatter={(d) =>
                      shortDate.format(new Date(`${d}T00:00:00`))
                    }
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => compactCurrency.format(Number(v))}
                  />
                  <Tooltip
                    contentStyle={tooltipContentStyle}
                    formatter={(value) =>
                      currencyFull.format(
                        typeof value === "number" ? value : Number(value) || 0,
                      )
                    }
                    labelFormatter={(label) => label}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{
                      r: 5,
                      fill: "var(--chart-1)",
                      stroke: "var(--background)",
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60 shadow-md transition-shadow hover:shadow-lg">
          <CardHeader className="border-b border-border/40 pb-4">
            <CardTitle className="text-2xl">
              {t("dashboard.charts.ordersPerDay")}
            </CardTitle>
            <CardDescription>
              {t("dashboard.hints.dailyOrderVolume")}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[280px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={ordersPerDay}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                  barCategoryGap="18%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-border/60"
                  />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={tooltipContentStyle}
                    formatter={(value) => [
                      `${typeof value === "number" ? value : (value ?? "")}`,
                      t("dashboard.charts.orders"),
                    ]}
                    labelFormatter={(label) => `${label}`}
                  />
                  <Bar
                    dataKey="orders"
                    fill="var(--chart-2)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/60 shadow-md transition-shadow hover:shadow-lg">
        <CardHeader className="border-b border-border/40 pb-4">
          <CardTitle className="text-2xl">
            {t("dashboard.recentOrders")}
          </CardTitle>
          <CardDescription>
            {t("dashboard.hints.latestTransactions")}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <RecentOrdersTable orders={stats.recentOrders} />
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  trailing,
  featured = false,
}: {
  title: string;
  value: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
  trailing?: ReactNode;
  /** Ink card with gold accents (used for revenue). */
  featured?: boolean;
}) {
  return (
    <Card
      className={cn(
        "surface-premium surface-premium-hover gap-0 overflow-hidden",
        // `!`: .surface-premium sets bg-card, which would otherwise win and hide the ivory text.
        featured && "border-transparent bg-ink! text-ivory dark:border-gold/30",
      )}
    >
      {featured && (
        <div className="pointer-events-none absolute -end-16 -top-16 size-48 rounded-full bg-gold/25 blur-3xl" />
      )}
      <div className="relative flex items-start justify-between gap-3 px-6 pt-6">
        <p
          className={cn(
            "text-[10.5px] font-semibold uppercase tracking-[0.24em]",
            featured ? "text-gold-soft/80" : "text-muted-foreground",
          )}
        >
          {title}
        </p>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full border",
            featured ? "border-gold/40 text-gold" : "border-border bg-muted/60 text-primary",
          )}
        >
          <Icon className="size-[18px]" aria-hidden />
        </span>
      </div>
      <CardContent className="relative space-y-2 pt-5 pb-6">
        <p className="font-display text-4xl font-semibold leading-none lining-nums tabular-nums">
          {/* LTR island: keeps "1,234 US$" in order inside RTL cards without changing alignment. */}
          <span dir="ltr">{value}</span>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn("text-xs", featured ? "text-ivory/55" : "text-muted-foreground")}>{hint}</p>
          {trailing}
        </div>
      </CardContent>
    </Card>
  );
}
