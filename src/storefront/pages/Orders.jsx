"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Link } from "@/storefront/lib/router";
import { useOrders } from "@/storefront/hooks/useOrders";
import { cancelOrder } from "@/storefront/services/orders.service";
import { forgetCustomerAction } from "@/server/actions/customer";
import { formatPrice } from "@/storefront/lib/utils";
import Loading from "@/storefront/ui/Loading";
import TrackOrderForm from "@/storefront/features/order/TrackOrderForm";
import OrderCard from "@/storefront/features/order/OrderCard";

/** Orders placed or tracked on this device. No account: ownership comes from the encrypted cookie. */
export default function Orders() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { orders: saved, isLoading } = useOrders();
  // Orders found with "Track an order" in this visit. Shown even if the device
  // cookie could not be saved (they still join the saved list when it can).
  const [tracked, setTracked] = useState([]);
  const orders = [...tracked.filter((o) => !saved.some((s) => s.id === o.id)), ...saved];

  const cancel = useMutation({
    mutationFn: cancelOrder,
    onSuccess: () => {
      toast.success(t("orders.cancelled"));
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => toast.error(t(`orders.errors.${err?.code === "notPending" ? "notPending" : "cancelFailed"}`)),
  });

  const forget = useMutation({
    mutationFn: forgetCustomerAction,
    onSuccess: () => {
      toast.success(t("orders.forgotten"));
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["customer"] });
    },
  });

  if (isLoading) return <Loading />;

  return (
    <div className="bg-canvas min-h-screen">
      <div className="mx-auto max-w-4xl px-6 py-12">
        <h1 className="text-5xl font-medium sm:text-6xl">{t("orders.title")}</h1>
        <p className="text-muted mt-3 max-w-xl">{t("orders.deviceNote")}</p>

        <div className="mt-10 space-y-4">
          {orders.length === 0 ? (
            <div className="border-line bg-popover rounded-[1.75rem] border p-8 text-center">
              <p className="text-muted">{t("orders.empty")}</p>
              <Link
                to="/products"
                className="bg-ink text-ivory hover:bg-primary mt-6 inline-block rounded-full px-8 py-3 text-xs font-bold tracking-[0.18em] uppercase transition-colors duration-500"
              >
                {t("orders.continueShopping")}
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                formatPrice={formatPrice}
                cancelling={cancel.isPending && cancel.variables === order.id}
                onCancel={() => cancel.mutate(order.id)}
              />
            ))
          )}
        </div>

        <TrackOrderForm
          onFound={(order) => setTracked((list) => [order, ...list.filter((o) => o.id !== order.id)])}
        />

        {orders.length > 0 && (
          <div className="mt-10 text-center">
            <button
              type="button"
              disabled={forget.isPending}
              onClick={() => forget.mutate()}
              className="text-muted hover:text-foreground cursor-pointer text-sm underline underline-offset-4 disabled:opacity-60"
            >
              {t("orders.forgetMe")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
