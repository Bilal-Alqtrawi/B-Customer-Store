import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));

const { encrypt, decrypt, withOrder } = await import("@/server/customer-cookie");

const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const data = {
  v: 1 as const,
  contact: { name: "Sam Lee", email: "sam@example.com", phone: "+15550102030" },
  orders: [{ id: ID(1), email: "sam@example.com" }],
};

describe("customer cookie (AES-256-GCM)", () => {
  beforeAll(() => {
    process.env.COOKIE_SECRET = "test-secret-that-is-at-least-32-characters";
  });

  it("round-trips and is not readable as plain text", () => {
    const sealed = encrypt(data);
    expect(sealed).not.toContain("sam@example.com");
    expect(decrypt(sealed)).toEqual(data);
  });

  it("rejects a tampered value", () => {
    const sealed = encrypt(data);
    const flipped = sealed.slice(0, -2) + (sealed.endsWith("A") ? "BB" : "AA");
    expect(decrypt(flipped)).toBeNull();
    expect(decrypt("garbage")).toBeNull();
    expect(decrypt(undefined)).toBeNull();
  });

  it("rejects a value sealed with another secret", () => {
    const sealed = encrypt(data);
    process.env.COOKIE_SECRET = "another-secret-that-is-at-least-32-chars!";
    expect(decrypt(sealed)).toBeNull();
    process.env.COOKIE_SECRET = "test-secret-that-is-at-least-32-characters";
  });

  it("refuses to run with a short secret", () => {
    process.env.COOKIE_SECRET = "short";
    expect(() => encrypt(data)).toThrow(/COOKIE_SECRET/);
    process.env.COOKIE_SECRET = "test-secret-that-is-at-least-32-characters";
  });

  it("keeps the newest 10 orders without duplicates", () => {
    let d = { v: 1 as const, orders: [] as { id: string; email: string }[] };
    for (let i = 1; i <= 12; i++) d = withOrder(d, ID(i), "a@b.co");
    d = withOrder(d, ID(5), "a@b.co");
    expect(d.orders).toHaveLength(10);
    expect(d.orders[0].id).toBe(ID(5));
    expect(new Set(d.orders.map((o) => o.id)).size).toBe(10);
  });
});
