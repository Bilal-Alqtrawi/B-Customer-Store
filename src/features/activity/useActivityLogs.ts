"use client";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { getActivityLogs } from "@/lib/api";
import { handleSupabaseError } from "@/lib/api";
import type { AuditLog } from "@/types/commerce";

export type ActivityKind = "order" | "payment" | "user" | "other";

/** A log row plus the human-readable things it points at (order number, user email). */
export interface ActivityEntry {
  log: AuditLog;
  kind: ActivityKind;
  orderId: string | null;
  orderNumber: string | null;
  targetUser: string | null;
}

const KIND_BY_PREFIX: Record<string, ActivityKind> = { order: "order", payment: "payment", user: "user" };

function orderIdOf(log: AuditLog): string | null {
  if (log.entity_type === "order") return log.entity_id ?? null;
  const fromMeta = log.metadata?.order_id;
  return typeof fromMeta === "string" ? fromMeta : null;
}

async function loadActivity(limit: number): Promise<ActivityEntry[]> {
  const { logs } = await getActivityLogs(limit);

  // audit_logs only stores ids: resolve order numbers and user emails in two queries.
  const orderIds = [...new Set(logs.map(orderIdOf).filter((id): id is string => !!id))];
  const userIds = [
    ...new Set(logs.filter((l) => l.entity_type === "user" && l.entity_id).map((l) => l.entity_id as string)),
  ];

  const [orders, users] = await Promise.all([
    orderIds.length
      ? supabase.from("orders").select("id, order_number").in("id", orderIds)
      : Promise.resolve({ data: [], error: null }),
    userIds.length
      ? supabase.from("users").select("id, email, full_name").in("id", userIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (orders.error) handleSupabaseError(orders.error, "Failed to load orders for activity");
  if (users.error) handleSupabaseError(users.error, "Failed to load users for activity");

  const numberById = new Map((orders.data ?? []).map((o) => [o.id as string, o.order_number as string]));
  const userById = new Map(
    (users.data ?? []).map((u) => [u.id as string, (u.full_name as string) || (u.email as string)]),
  );

  return logs.map((log) => {
    const orderId = orderIdOf(log);
    return {
      log,
      kind: KIND_BY_PREFIX[log.action.split(".")[0]] ?? "other",
      orderId,
      orderNumber: orderId ? (numberById.get(orderId) ?? null) : null,
      targetUser: log.entity_type === "user" && log.entity_id ? (userById.get(log.entity_id) ?? null) : null,
    };
  });
}

export function useActivityLogs(limit = 100) {
  return useQuery({
    queryKey: ["activity-logs", limit],
    queryFn: () => loadActivity(limit),
    staleTime: 30_000,
  });
}
