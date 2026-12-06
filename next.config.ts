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
  // Transfer receipts (photos/PDF up to 5 MB) are sent to a Server Action.
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
    // Import only the parts of these packages a file uses (smaller store bundles).
    optimizePackageImports: ["motion", "@heroicons/react", "react-icons", "swiper"],
  },
  // Basic hardening for every page (store + admin). No CSP yet: inline scripts
  // (intro script, next-intl) would need nonces first.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
            : []),
        ],
      },
    ];
  },
  // Phase 10: customers have no accounts. Old account URLs go somewhere useful.
  async redirects() {
    return [
      { source: "/:locale(en|ar)/auth/:path*", destination: "/:locale/orders", permanent: true },
      { source: "/:locale(en|ar)/email-confirm", destination: "/:locale", permanent: true },
      { source: "/:locale(en|ar)/profile", destination: "/:locale/orders", permanent: true },
    ];
  },
  images: {
    // AVIF first (smallest), WebP fallback. Product photos are the heaviest thing the store loads.
    formats: ["image/avif", "image/webp"],
    // Optimized images are cached for a month (URLs of uploads change when the file changes).
    minimumCacheTTL: 2592000,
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
      // Demo catalogue photos (seeds/demo_*.sql).
      { protocol: "https", hostname: "cdn.dummyjson.com", pathname: "/product-images/**" },
    ],
  },
};

export default withNextIntl(nextConfig);
