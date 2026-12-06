/**
 * Short-lived cache of the signed-in user's role for the proxy (src/proxy.ts), so moving between
 * dashboard pages does not query `public.users` on every request (~300 ms each from far away).
 *
 * Value: `<userId>.<role>.<expiresAtSeconds>.<hmac>`; HMAC-SHA256 with COOKIE_SECRET (Web Crypto,
 * runs in the proxy). Bound to the user id, valid 5 minutes, httpOnly. Without a COOKIE_SECRET of
 * 32+ characters nothing is cached and the role is read every time (old behaviour).
 * This only decides which UI shell is shown; the data is still protected by RLS (`is_admin()`),
 * so a role change reaches the dashboard pages within 5 minutes and the data at once.
 */
export const ROLE_COOKIE = "bc-role";
export const ROLE_TTL_SECONDS = 300;

const encoder = new TextEncoder();
let keyPromise: Promise<CryptoKey> | null = null;

function getKey(): Promise<CryptoKey> | null {
  const secret = process.env.COOKIE_SECRET;
  if (!secret || secret.length < 32) return null;
  keyPromise ??= crypto.subtle.importKey(
    "raw",
    encoder.encode(`role-cookie:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  return keyPromise;
}

const toB64Url = (buf: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

/** Signed cookie value, or null when no secret is configured. */
export async function signRole(userId: string, role: string, now = Date.now()) {
  const key = await getKey();
  if (!key) return null;
  const payload = `${userId}.${role}.${Math.floor(now / 1000) + ROLE_TTL_SECONDS}`;
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return `${payload}.${toB64Url(sig)}`;
}

/** The cached role when the cookie is valid, unexpired and belongs to `userId`; else null. */
export async function readRole(value: string | undefined, userId: string, now = Date.now()) {
  const key = getKey();
  if (!value || !key) return null;
  const parts = value.split(".");
  if (parts.length !== 4) return null;
  const [id, role, exp, sig] = parts;
  if (id !== userId || !(Number(exp) * 1000 > now)) return null;
  try {
    const ok = await crypto.subtle.verify(
      "HMAC",
      await key,
      fromB64Url(sig),
      encoder.encode(`${id}.${role}.${exp}`),
    );
    return ok ? role : null;
  } catch {
    return null;
  }
}
