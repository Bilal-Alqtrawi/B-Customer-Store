import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/storefront/lib/site";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/*/dashboard",
          "/*/login",
          "/*/cart",
          "/*/checkout",
          "/*/wishlist",
          "/*/orders",
        ],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
