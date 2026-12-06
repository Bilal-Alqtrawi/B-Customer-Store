"use client";

/**
 * All recharts code of the dashboard lives here, and pages load it through `lazy-charts.tsx`.
 * recharts is one of the biggest libraries in the admin: kept out of the page bundle, the page
 * (cards, tables) renders first and the chart code downloads while the data is still loading.
 */
import type { CSSProperties } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { SeriesPoint } from "../api";

const tooltipStyle: CSSProperties = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--popover)",
  color: "var(--popover-foreground)",
  fontSize: 13,
  boxShadow: "0 8px 24px -4px rgb(0 0 0 / 0.12)",
};

const tick = { fontSize: 11, fill: "var(--muted-foreground)" };

/** Overview: revenue per day (line). */
export function SalesLineChart({
  series,
  formatDate,
  formatAxisMoney,
  formatMoney,
}: {
  series: SeriesPoint[];
  formatDate: (date: string) => string;
  formatAxisMoney: (value: number) => string;
  formatMoney: (value: number) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/60" />
        <XAxis
          dataKey="date"
          tick={tick}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tickFormatter={(d) => formatDate(String(d))}
        />
        <YAxis
          tick={tick}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatAxisMoney(Number(v))}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value) => formatMoney(typeof value === "number" ? value : Number(value) || 0)}
          labelFormatter={(label) => label}
        />
        <Line
          type="monotone"
          dataKey="revenue"
          stroke="var(--chart-1)"
          strokeWidth={2.5}
          dot={false}
          activeDot={{ r: 5, fill: "var(--chart-1)", stroke: "var(--background)", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Overview: orders per weekday (bars). */
export function OrdersBarChart({
  data,
  ordersLabel,
}: {
  data: { day: string; orders: number }[];
  ordersLabel: string;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }} barCategoryGap="18%">
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/60" />
        <XAxis dataKey="day" tick={tick} tickLine={false} axisLine={false} />
        <YAxis tick={tick} tickLine={false} axisLine={false} allowDecimals={false} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value) => [`${typeof value === "number" ? value : (value ?? "")}`, ordersLabel]}
          labelFormatter={(label) => `${label}`}
        />
        <Bar dataKey="orders" fill="var(--chart-2)" radius={[6, 6, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Analytics: revenue (line) + orders (bars) on two axes. */
export function RevenueOrdersChart({
  series,
  formatDate,
  formatAxisMoney,
  formatTooltip,
}: {
  series: SeriesPoint[];
  formatDate: (date: string) => string;
  formatAxisMoney: (value: number) => string;
  formatTooltip: (value: number, name: string) => [string, string];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border/60" />
        <XAxis
          dataKey="date"
          tick={tick}
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tickFormatter={(d) => formatDate(String(d))}
        />
        <YAxis
          yAxisId="revenue"
          tick={tick}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatAxisMoney(Number(v))}
        />
        <YAxis
          yAxisId="orders"
          orientation="right"
          allowDecimals={false}
          tick={tick}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          contentStyle={{ ...tooltipStyle, boxShadow: undefined }}
          labelFormatter={(d) => formatDate(String(d))}
          formatter={(value, name) => formatTooltip(Number(value), String(name))}
        />
        <Bar yAxisId="orders" dataKey="orders" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={24} />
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
  );
}
