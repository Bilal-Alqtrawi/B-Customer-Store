import { supabase } from "./supabase";
import { AuthRequiredError, isAuthErrorCode } from "./session-errors";
import type { AuditLog } from "@/types/commerce";

// Error handling helper
export function handleSupabaseError(
  error: { message?: string; code?: string },
  context: string,
): never {
  // Missing/expired admin session: Providers sends the user to /login, no need to log it.
  if (isAuthErrorCode(error?.code)) {
    throw new AuthRequiredError(error?.message);
  }

  // Log readable text (an object prints as "Object" in the forwarded dev log).
  console.error(`${context}: [${error?.code ?? "no-code"}] ${error?.message ?? "unknown error"}`);

  if (
    error?.message?.includes("network") ||
    error?.message?.includes("fetch")
  ) {
    throw new Error(
      "Network error. Please check your connection and try again.",
    );
  }

  if (error?.code === "PGRST116") {
    throw new Error("Resource not found.");
  }

  if (error?.code === "23505") {
    throw new Error("A record with this information already exists.");
  }

  if (error?.code === "23503") {
    throw new Error("This operation violates a data relationship.");
  }

  throw new Error(error?.message || `An error occurred: ${context}`);
}

/* Activity Logs */
export async function getActivityLogs(
  limit = 50,
  offset = 0,
): Promise<{ logs: AuditLog[]; total: number }> {
  const { data, error, count } = await supabase
    .from("audit_logs")
    .select(
      `
      *,
      user:users(id, full_name, email)
    `,
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    handleSupabaseError(error, "Failed to fetch activity logs");
  }

  return { logs: (data as AuditLog[]) ?? [], total: count ?? 0 };
}

export async function logActivity(
  action: string,
  entityType: string,
  entityId?: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  const { error } = await supabase.from("audit_logs").insert({
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata: metadata ?? {},
  });

  if (error) {
    console.error("Failed to log activity:", error.message);
  }
}
