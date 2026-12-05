"use server";

import { z } from "zod";
import { supabaseAdmin } from "@/server/supabase-server";
import { rateLimit } from "@/server/rate-limit";

/** Matches the `receipts` bucket in migration 013. */
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "application/pdf": "pdf",
};
const MAX_BYTES = 5 * 1024 * 1024;

const fields = z.object({
  orderId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email().max(254),
  reference: z.string().trim().max(60).optional(),
});

export type ReceiptResult = { ok: true } | { ok: false; error: "invalid" | "tooLarge" | "notFound" | "rateLimited" | "failed" };

/**
 * Bank / e-wallet transfer: the customer uploads a screenshot or PDF of the transfer.
 * The file goes to the PRIVATE `receipts` bucket with the service role (customers have no
 * accounts), and `guest_attach_receipt` checks that the email matches the order.
 * Only admins can open it (signed URL in the order sheet).
 */
export async function uploadReceiptAction(form: FormData): Promise<ReceiptResult> {
  if (!(await rateLimit("receipt", 6, 10 * 60_000))) return { ok: false, error: "rateLimited" };

  const parsed = fields.safeParse({
    orderId: form.get("orderId"),
    email: form.get("email"),
    reference: form.get("reference") || undefined,
  });
  const file = form.get("file");
  if (!parsed.success || !(file instanceof File) || file.size === 0) return { ok: false, error: "invalid" };
  const ext = TYPES[file.type];
  if (!ext) return { ok: false, error: "invalid" };
  if (file.size > MAX_BYTES) return { ok: false, error: "tooLarge" };

  const { orderId, email, reference } = parsed.data;
  let db;
  try {
    db = supabaseAdmin();
  } catch {
    return { ok: false, error: "failed" };
  }

  const path = `${orderId}/${crypto.randomUUID()}.${ext}`;
  const { error: upError } = await db.storage.from("receipts").upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (upError) {
    console.error("[receipt] upload:", upError.message);
    return { ok: false, error: "failed" };
  }

  const { error } = await db.rpc("guest_attach_receipt", {
    p_order_id: orderId,
    p_email: email,
    p_path: path,
    p_reference: reference ?? null,
  });
  if (error) {
    await db.storage.from("receipts").remove([path]); // don't keep files for wrong orders
    if (error.code === "P0002") return { ok: false, error: "notFound" };
    console.error("[receipt] attach:", error.code, error.message);
    return { ok: false, error: "failed" };
  }
  return { ok: true };
}
