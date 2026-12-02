"use client";

import React from "react";
import { Eye, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusSelect } from "@/components/shared/status-select";
import type { Order, OrderStatus, PaymentStatus } from "@/types/commerce";
import { isTestPayment } from "@/services/api/settings";
import {
  isFinalOrderStatus,
  orderStatusOptions,
  paymentStatusOptions,
} from "./order-status.config";
import { orderCustomer, orderLabel } from "./order-customer";

interface OrderRowProps {
  order: Order;
  t: (key: string) => string;
  currency: Intl.NumberFormat;
  dt: Intl.DateTimeFormat;
  isPending: boolean;
  onView: (order: Order) => void;
  onDelete: (id: string) => void;
  onStatusChange: (order: Order, status: OrderStatus) => void;
  onPaymentStatusChange: (paymentId: string, status: PaymentStatus) => void;
}

export const OrderRow = React.memo(
  ({
    order,
    t,
    currency,
    dt,
    isPending,
    onView,
    onDelete,
    onStatusChange,
    onPaymentStatusChange,
  }: OrderRowProps) => {
    const customer = orderCustomer(order);
    const payment = order.payments?.[0];
    const canDelete = isFinalOrderStatus(order.status);

    return (
      <tr className="hover:bg-muted/25 transition-colors duration-150">
        <td className="px-4 py-3">
          <p className="font-medium">{customer.name ?? t("dashboard.unknownCustomer")}</p>
          <p className="text-muted-foreground text-xs">
            <span dir="ltr">{orderLabel(order)}</span>
            {customer.email ? ` · ${customer.email}` : ""}
          </p>
        </td>
        <td className="px-4 py-3 tabular-nums font-medium">
          {currency.format(order.total_amount)}
        </td>
        <td className="px-4 py-3">
          <StatusSelect
            value={order.status}
            options={orderStatusOptions(order.status, t)}
            disabled={isPending || isFinalOrderStatus(order.status)}
            ariaLabel={t("orders.statusLabel")}
            onChange={(value) => onStatusChange(order, value as OrderStatus)}
          />
        </td>
        <td className="px-4 py-3">
          {payment ? (
            <div className="flex flex-col items-start gap-1">
              <StatusSelect
                value={payment.status}
                options={paymentStatusOptions(payment.status, t)}
                disabled={isPending || payment.status === "refunded"}
                ariaLabel={t("orders.paymentStatus")}
                onChange={(value) =>
                  onPaymentStatusChange(payment.id, value as PaymentStatus)
                }
              />
              <span className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
                {t(`orders.paymentMethods.${payment.method}`)}
                {isTestPayment(payment.payment_data) && (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-1.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                    {t("payments.testBadge")}
                  </span>
                )}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground text-xs">—</span>
          )}
        </td>
        <td className="text-muted-foreground px-4 py-3 text-xs tabular-nums">
          {dt.format(new Date(order.created_at))}
        </td>
        <td className="px-4 py-3 text-end">
          <div className="flex items-center justify-end gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-9 rounded-lg text-muted-foreground hover:text-foreground"
              onClick={() => onView(order)}
              aria-label={t("orders.viewDetails")}
            >
              <Eye className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="text-destructive hover:text-destructive size-9 rounded-lg"
              onClick={() => onDelete(order.id)}
              disabled={isPending || !canDelete}
              title={canDelete ? undefined : t("orders.deleteOnlyFinal")}
              aria-label={t("orders.deleteOrder")}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </td>
      </tr>
    );
  },
);

OrderRow.displayName = "OrderRow";
