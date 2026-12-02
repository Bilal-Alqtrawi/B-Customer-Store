import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

// Fake Supabase session: who is logged in and which role their profile has.
const auth = vi.hoisted(() => ({
  user: null as { id: string } | null,
  role: null as string | null,
  createClientCalls: 0,
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => {
    auth.createClientCalls++;
    return {
      auth: { getUser: async () => ({ data: { user: auth.user } }) },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: auth.role ? { role: auth.role } : null,
            }),
          }),
        }),
      }),
    };
  },
}));

// next-intl is not under test: just pass the request through.
vi.mock("next-intl/middleware", () => ({
  default: () => () => NextResponse.next(),
}));

const { proxy: middleware } = await import("../src/proxy");

const run = (path: string) =>
  middleware(new NextRequest(new URL(path, "http://localhost:3000")));

const location = (res: Response) => {
  const loc = res.headers.get("location");
  return loc ? new URL(loc).pathname : null;
};

describe("middleware admin guard", () => {
  beforeEach(() => {
    auth.user = null;
    auth.role = null;
    auth.createClientCalls = 0;
  });

  it("sends anonymous visitors from the dashboard to login", async () => {
    const res = await run("/en/dashboard/products");
    expect(res.status).toBe(307);
    expect(location(res)).toBe("/en/login");
  });

  it("sends customers away from the dashboard to the store home", async () => {
    auth.user = { id: "u1" };
    auth.role = "customer";
    const res = await run("/ar/dashboard");
    expect(location(res)).toBe("/ar");
  });

  it("treats a user without a profile row as a customer", async () => {
    auth.user = { id: "u1" };
    const res = await run("/en/dashboard");
    expect(location(res)).toBe("/en");
  });

  it.each(["admin", "staff"])("lets %s into the dashboard", async (role) => {
    auth.user = { id: "u1" };
    auth.role = role;
    const res = await run("/en/dashboard/orders");
    expect(location(res)).toBeNull();
  });

  it("redirects a logged-in admin from login to the dashboard", async () => {
    auth.user = { id: "u1" };
    auth.role = "admin";
    const res = await run("/en/login");
    expect(location(res)).toBe("/en/dashboard");
  });

  it("shows the login page to customers and anonymous visitors", async () => {
    expect(location(await run("/en/login"))).toBeNull();
    auth.user = { id: "u1" };
    auth.role = "customer";
    expect(location(await run("/en/login"))).toBeNull();
  });

  it("does not guard (or call Supabase for) storefront pages", async () => {
    const res = await run("/en/products");
    expect(location(res)).toBeNull();
    expect(auth.createClientCalls).toBe(0);
  });

  it("does not match lookalike paths such as /en/dashboards", async () => {
    await run("/en/dashboards");
    expect(auth.createClientCalls).toBe(0);
  });
});
