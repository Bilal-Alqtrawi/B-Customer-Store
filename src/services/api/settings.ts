import { supabase } from "@/lib/supabase";
import { handleSupabaseError } from "@/lib/api";

/** Store-wide switches (`app_settings`, migration 005). */
export interface AppSettings {
  mock_payments_enabled: boolean;
  updated_at: string | null;
}

export async function getAppSettings(): Promise<AppSettings> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("mock_payments_enabled, updated_at")
    .maybeSingle();
  if (error) handleSupabaseError(error, "Failed to load settings");
  return {
    mock_payments_enabled: Boolean(data?.mock_payments_enabled),
    updated_at: data?.updated_at ?? null,
  };
}

/** Admin only (RLS). Turns the mock gateway on or off for the whole store. */
export async function setMockPayments(enabled: boolean): Promise<AppSettings> {
  const { data, error } = await supabase
    .from("app_settings")
    .update({ mock_payments_enabled: enabled })
    .eq("id", true)
    .select("mock_payments_enabled, updated_at")
    .single();
  if (error) handleSupabaseError(error, "Failed to update settings");
  return data as AppSettings;
}

/** True when the payment was captured by the mock gateway. */
export function isTestPayment(paymentData: Record<string, unknown> | null | undefined): boolean {
  return paymentData?.mode === "test";
}
