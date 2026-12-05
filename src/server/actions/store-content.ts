"use server";

import { cookies } from "next/headers";
import { revalidatePath, updateTag } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { STORE_TAGS, type StoreTag } from "@/server/store-content";

const VALID = new Set<string>(Object.values(STORE_TAGS));

/** True when the caller has an admin/staff session (same rule as RLS `is_admin()`). */
async function callerIsAdmin(): Promise<boolean> {
  const store = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { cookies: { getAll: () => store.getAll(), setAll: () => {} } },
  );
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return false;
  const { data, error } = await supabase.rpc("is_admin");
  return !error && data === true;
}

/**
 * Called by the dashboard right after it saved store content (the write itself goes
 * through Supabase + RLS). Expires the store cache so the change shows on the next request.
 */
export async function revalidateStoreContent(tags: StoreTag[]): Promise<{ ok: boolean }> {
  if (!(await callerIsAdmin())) return { ok: false };
  for (const tag of tags) if (VALID.has(tag)) updateTag(tag);
  // Pages rendered at build time (SSG) hold the old text in their HTML too.
  revalidatePath("/[locale]", "layout");
  return { ok: true };
}
