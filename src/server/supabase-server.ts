import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

let admin: SupabaseClient | null = null;
let publicClient: SupabaseClient | null = null;

/**
 * Service role client: bypasses RLS. Server only (Server Actions), never sent to the browser.
 * Used only for guest orders (guest_* RPCs are granted to service_role only).
 */
export function supabaseAdmin(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set (needed for guest checkout).");
  admin ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

/** Anonymous client for public reads (active products) on the server. */
export function supabasePublic(): SupabaseClient {
  publicClient ??= createClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return publicClient;
}
