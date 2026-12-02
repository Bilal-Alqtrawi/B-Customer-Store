"use client";

import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/lib/supabase";
import { handleSupabaseError } from "@/lib/api";
import type { OrderStatus } from "@/types/commerce";

/** Shapes returned by the RPCs in supabase/migrations/003_admin_analytics.sql */

export interface SeriesPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface RecentOrder {
  id: string;
  /** migration 007 */
  orderNumber?: string;
  customer: string | null;
  amount: number;
  status: OrderStatus;
  date: string;
}

export interface DashboardStats {
  days: number;
  totalRevenue: number;
  prevRevenue: number;
  periodOrders: number;
  prevOrders: number;
  avgOrderValue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  series: SeriesPoint[];
  statusBreakdown: Partial<Record<OrderStatus, number>>;
  recentOrders: RecentOrder[];
}

export interface TopProduct {
  product_id: string;
  name: string;
  image_url: string | null;
  units: number;
  revenue: number;
}

export interface AdminNotifications {
  newOrders: {
    id: string;
    /** migration 007 */
    order_number?: string;
    customer: string | null;
    total_amount: number;
    status: OrderStatus;
    created_at: string;
  }[];
  lowStock: { id: string; name: string; stock: number; image_url: string | null }[];
}

export const LOW_STOCK_THRESHOLD = 5;

/** % change vs the previous period; null when there is no baseline. */
export function growthPercent(current: number, previous: number): number | null {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

export async function getDashboardStats(days = 30): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc("admin_dashboard_stats", {
    p_days: days,
  });
  if (error) handleSupabaseError(error, "Failed to load dashboard stats");
  const stats = data as DashboardStats;
  // NUMERIC comes back as number or string depending on size; normalize.
  return {
    ...stats,
    totalRevenue: Number(stats.totalRevenue),
    prevRevenue: Number(stats.prevRevenue),
    avgOrderValue: Number(stats.avgOrderValue),
    series: stats.series.map((p) => ({ ...p, revenue: Number(p.revenue) })),
    recentOrders: stats.recentOrders.map((o) => ({ ...o, amount: Number(o.amount) })),
  };
}

export async function getTopProducts(days = 30, limit = 5): Promise<TopProduct[]> {
  const { data, error } = await supabase.rpc("admin_top_products", {
    p_days: days,
    p_limit: limit,
  });
  if (error) handleSupabaseError(error, "Failed to load top products");
  return ((data ?? []) as TopProduct[]).map((p) => ({
    ...p,
    units: Number(p.units),
    revenue: Number(p.revenue),
  }));
}

export async function getAdminNotifications(
  lowStock = LOW_STOCK_THRESHOLD,
): Promise<AdminNotifications> {
  const { data, error } = await supabase.rpc("admin_notifications", {
    p_low_stock: lowStock,
  });
  if (error) handleSupabaseError(error, "Failed to load notifications");
  return data as AdminNotifications;
}

export function useDashboardStats(days = 30) {
  return useQuery({
    queryKey: ["admin", "dashboard-stats", days],
    queryFn: () => getDashboardStats(days),
    staleTime: 60_000,
  });
}

export function useTopProducts(days = 30, limit = 5) {
  return useQuery({
    queryKey: ["admin", "top-products", days, limit],
    queryFn: () => getTopProducts(days, limit),
    staleTime: 60_000,
  });
}

export function useAdminNotifications() {
  return useQuery({
    queryKey: ["admin", "notifications"],
    queryFn: () => getAdminNotifications(),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}
