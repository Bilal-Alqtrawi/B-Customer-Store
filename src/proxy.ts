import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { locales, defaultLocale } from "@/i18n";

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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isStaff = false;
  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();
    isStaff = profile?.role === "admin" || profile?.role === "staff";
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
