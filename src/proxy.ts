import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { locales, defaultLocale } from "@/i18n";
import { readRole, ROLE_COOKIE, ROLE_TTL_SECONDS, signRole } from "@/server/role-cookie";

const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localeDetection: true,
  localePrefix: "always",
  // The storefront only ships en/ar, so don't advertise the other locales.
  alternateLinks: false,
});

const ADMIN_PATH = /^\/([a-z]{2})\/(dashboard|login)(\/|$)/;


export async function proxy(request: NextRequest) {
  const intlResponse = intlMiddleware(request);

  const match = request.nextUrl.pathname.match(ADMIN_PATH);
  // Storefront pages never need a Supabase round-trip here.
  if (!match) return intlResponse;

  const [, locale, section] = match;

  const cookiesToForward: {
    name: string;
    value: string;
    options?: Parameters<NextResponse["cookies"]["set"]>[2];
  }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach((c) => {
            request.cookies.set(c.name, c.value);
            cookiesToForward.push(c);
          });
        },
      },
    },
  );

  // getClaims() verifies the session JWT locally when the project signs with asymmetric keys
  // (public keys are fetched once and cached), so most admin navigations skip the round trip
  // to Supabase Auth that getUser() made on every request. With a legacy shared secret it
  // falls back to asking the Auth server, same as before. It also refreshes an expired session.
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  const user = userId ? { id: userId } : null;

  // Role: from the signed short-lived cookie when possible (see server/role-cookie.ts),
  // otherwise one query, then cached for the next navigations.
  let role: string | null = null;
  let freshRoleCookie: string | null = null;
  if (user) {
    role = await readRole(request.cookies.get(ROLE_COOKIE)?.value, user.id);
    if (!role) {
      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();
      const dbRole: string = profile?.role ?? "customer";
      role = dbRole;
      freshRoleCookie = await signRole(user.id, dbRole);
    }
  }
  const isStaff = role === "admin" || role === "staff";
  if (freshRoleCookie) {
    cookiesToForward.push({
      name: ROLE_COOKIE,
      value: freshRoleCookie,
      options: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ROLE_TTL_SECONDS,
      },
    });
  }

  const redirect = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    const res = NextResponse.redirect(url);
    cookiesToForward.forEach(({ name, value, options }) =>
      res.cookies.set(name, value, options),
    );
    return res;
  };

  if (section === "dashboard") {
    if (!user) return redirect(`/${locale}/login`);
    // A customer account must never see the admin UI.
    if (!isStaff) return redirect(`/${locale}`);
  }

  if (section === "login" && user && isStaff) {
    return redirect(`/${locale}/dashboard`);
  }

  // Forward refreshed auth cookies on the normal response.
  cookiesToForward.forEach(({ name, value, options }) =>
    intlResponse.cookies.set(name, value, options),
  );
  return intlResponse;
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
