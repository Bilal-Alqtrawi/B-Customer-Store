import type { Metadata } from "next";
import Orders from "@/storefront/pages/Orders";

export const metadata: Metadata = { title: "My orders" };

export default function Page() {
  return <Orders />;
}
