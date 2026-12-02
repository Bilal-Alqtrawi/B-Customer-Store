import type { Metadata } from "next";

/** Cart, checkout, wishlist and orders: personal to this device, never indexed. No login needed. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
