"use client";

import { useEffect, useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/lib/supabase";
import { usePermission } from "@/hooks/use-permission";
import { playChime } from "./chime";
import { useNewOrders } from "./new-orders-store";

interface OrderInsert {
  id: string;
  order_number: string | null;
  customer_name: string | null;
  total_amount: number | string;
  currency: string | null;
}

/**
 * Listens for new orders (Supabase Realtime, migration 011) while any dashboard page is
 * open: toast + chime + badge on the Orders menu, and refreshes order/KPI queries.
 * Realtime applies RLS, so only staff who can read orders get the events.
 */
export function NewOrdersListener() {
  const canView = usePermission("orders:view");
  const t = useTranslations("orders.live");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { count, add, reset } = useNewOrders();

  // Latest values for the long-lived subscription callback.
  const latest = useRef({ t, locale, router });
  useEffect(() => {
    latest.current = { t, locale, router };
  });

  const onOrdersPage = pathname.includes("/dashboard/orders");
  useEffect(() => {
    if (onOrdersPage && count > 0) reset();
  }, [onOrdersPage, count, reset]);

  useEffect(() => {
    if (!canView) return;
    const channel = supabase
      .channel("admin-new-orders")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        (payload) => {
          const o = payload.new as OrderInsert;
          const { t, locale, router } = latest.current;
          const number = o.order_number ?? o.id.slice(0, 8).toUpperCase();
          let total = String(o.total_amount);
          try {
            total = new Intl.NumberFormat(locale, { style: "currency", currency: o.currency || "USD" }).format(
              Number(o.total_amount),
            );
          } catch {
            /* keep the raw number */
          }

          add();
          playChime();
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["admin"] });
          toast.success(t("title", { number }), {
            description: [o.customer_name, total].filter(Boolean).join(" · "),
            duration: 12_000,
            action: {
              label: t("view"),
              onClick: () => router.push(`/${locale}/dashboard/orders?q=${encodeURIComponent(number)}`),
            },
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [canView, add, queryClient]);

  return null;
}
