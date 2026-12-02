import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

/**
 * Guest customer data, kept on the customer's device in ONE cookie that is:
 *  - encrypted + authenticated (AES-256-GCM, key from COOKIE_SECRET): unreadable and tamper-proof,
 *  - httpOnly: page JavaScript cannot read it (XSS can't steal it),
 *  - Secure in production, SameSite=Lax.
 * Never put card data here.
 */
export const CUSTOMER_COOKIE = "bc_customer";
const MAX_AGE = 60 * 60 * 24 * 90; // 90 days
const MAX_ORDERS = 10;

const contactSchema = z.object({
  name: z.string().max(120),
  email: z.string().max(254),
  phone: z.string().max(30),
});

const addressSchema = z.object({
  first_name: z.string().max(60),
  last_name: z.string().max(60),
  address: z.string().max(200),
  city: z.string().max(80),
  zip_code: z.string().max(20),
  country: z.string().max(60),
});

const payloadSchema = z.object({
  v: z.literal(1),
  contact: contactSchema.optional(),
  address: addressSchema.optional(),
  /** Orders placed/tracked on this device. The email proves ownership to the guest_* RPCs. */
  orders: z.array(z.object({ id: z.string().uuid(), email: z.string().max(254) })).max(MAX_ORDERS),
});

export type CustomerCookie = z.infer<typeof payloadSchema>;
export type SavedContact = z.infer<typeof contactSchema>;
export type SavedAddress = z.infer<typeof addressSchema>;

const EMPTY: CustomerCookie = { v: 1, orders: [] };

function key(): Buffer {
  const secret = process.env.COOKIE_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("COOKIE_SECRET must be set (32+ characters) to store guest checkout data.");
  }
  return createHash("sha256").update(secret).digest();
}

export function encrypt(data: CustomerCookie): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Returns null for anything that was not written by us (tampered, old key, garbage). */
export function decrypt(value: string | undefined): CustomerCookie | null {
  if (!value) return null;
  try {
    const raw = Buffer.from(value, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const json = Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    const parsed = payloadSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function readCustomer(): Promise<CustomerCookie> {
  const store = await cookies();
  return decrypt(store.get(CUSTOMER_COOKIE)?.value) ?? EMPTY;
}

export async function writeCustomer(data: CustomerCookie): Promise<void> {
  const store = await cookies();
  store.set(CUSTOMER_COOKIE, encrypt(data), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearCustomer(): Promise<void> {
  const store = await cookies();
  store.delete(CUSTOMER_COOKIE);
}

/** Newest first, no duplicates, capped. */
export function withOrder(data: CustomerCookie, id: string, email: string): CustomerCookie {
  const orders = [{ id, email }, ...data.orders.filter((o) => o.id !== id)].slice(0, MAX_ORDERS);
  return { ...data, orders };
}
