import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").hostname;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  // The compiler runs Babel on every file, which makes `next dev` very slow and
  // memory-hungry. Keep it for production builds only.
  reactCompiler: process.env.NODE_ENV === "production",
  // Phase 10: customers have no accounts. Old account URLs go somewhere useful.
  async redirects() {
    return [
      { source: "/:locale(en|ar)/auth/:path*", destination: "/:locale/orders", permanent: true },
      { source: "/:locale(en|ar)/email-confirm", destination: "/:locale", permanent: true },
      { source: "/:locale(en|ar)/profile", destination: "/:locale/orders", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      ...(supabaseHost
        ? [
            {
              protocol: "https" as const,
              hostname: supabaseHost,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      { protocol: "https", hostname: "placehold.co", pathname: "/**" },
    ],
  },
};

export default withNextIntl(nextConfig);
