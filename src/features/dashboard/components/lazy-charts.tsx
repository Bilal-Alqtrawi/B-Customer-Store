"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Lazy versions of `charts.tsx` (recharts loads in its own chunk, only on pages with charts). */
const loading = () => <Skeleton className="size-full rounded-xl" />;

export const SalesLineChart = dynamic(() => import("./charts").then((m) => m.SalesLineChart), {
  ssr: false,
  loading,
});
export const OrdersBarChart = dynamic(() => import("./charts").then((m) => m.OrdersBarChart), {
  ssr: false,
  loading,
});
export const RevenueOrdersChart = dynamic(
  () => import("./charts").then((m) => m.RevenueOrdersChart),
  { ssr: false, loading },
);

/** Start downloading the chart code early (call while the page data is loading). */
export function preloadCharts() {
  void import("./charts");
}
