import "server-only";
import { headers } from "next/headers";

/**
 * Small in-memory limiter (per server instance). Enough to stop casual abuse of
 * checkout / order lookup; use a shared store (e.g. Upstash) if you scale out.
 */
const hits = new Map<string, number[]>();

export async function rateLimit(bucket: string, limit: number, windowMs: number): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const keyName = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(keyName) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(keyName, recent);
    return false;
  }
  recent.push(now);
  hits.set(keyName, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return true;
}
