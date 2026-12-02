import type { Metadata } from "next";
import Cart from "@/storefront/pages/Cart";

export const metadata: Metadata = { title: "Cart" };

export default function Page() {
  return <Cart />;
}
