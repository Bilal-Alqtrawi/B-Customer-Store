"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/** Keep in sync with next.config.ts `images.remotePatterns`. */
const OPTIMIZED_PREFIXES = [
  "https://images.unsplash.com/",
  "https://placehold.co/",
  "https://cdn.dummyjson.com/product-images/",
  process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("https://")
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/`
    : null,
].filter((p): p is string => Boolean(p));

const FALLBACK =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f3f4f6"/><path d="M20 42l8-10 6 7 4-5 6 8z" fill="#d1d5db"/><circle cx="25" cy="24" r="4" fill="#d1d5db"/></svg>`,
  );

type Props = Omit<ImageProps, "src" | "alt"> & {
  src?: string | null;
  alt?: string | null;
};

/**
 * next/image for product pictures. Unknown hosts are served unoptimized
 * (so a URL typed into the admin never crashes the page), and a broken
 * or missing image falls back to a neutral placeholder.
 */
export default function ProductImage({ src, alt, sizes, ...rest }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const url = !src || failedSrc === src ? FALLBACK : src;
  const optimized =
    url.startsWith("/") || OPTIMIZED_PREFIXES.some((p) => url.startsWith(p));

  return (
    <Image
      {...rest}
      src={url}
      alt={alt ?? ""}
      sizes={sizes ?? (rest.fill ? "(max-width: 640px) 50vw, 25vw" : undefined)}
      unoptimized={!optimized}
      onError={() => setFailedSrc(src ?? null)}
    />
  );
}
