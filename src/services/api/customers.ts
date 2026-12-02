import { supabase } from "@/lib/supabase";
import { handleSupabaseError } from "@/lib/api";
import type { GuestCustomer } from "@/types/commerce";

/**
 * Customers have no accounts (Phase 10). The list is built from orders,
 * grouped by email, by the admin-only `admin_customers` RPC (migration 007).
 */
export async function getCustomers(): Promise<GuestCustomer[]> {
  const { data, error } = await supabase.rpc("admin_customers");
  if (error) handleSupabaseError(error, "Failed to fetch customers");

  return ((data ?? []) as GuestCustomer[]).map((c) => ({
    ...c,
    orders_count: Number(c.orders_count),
    total_spent: Number(c.total_spent),
  }));
}
