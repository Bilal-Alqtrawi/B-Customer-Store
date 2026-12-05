"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CreditCard, FlaskConical, ShieldCheck, ShoppingBag, XCircle, RefreshCw, Activity } from "lucide-react";
import type { ActivityEntry } from "./useActivityLogs";
import { useStoreCurrency } from "@/features/store/use-site-settings";

const ICONS: Record<string, typeof Activity> = {
  "order.placed": ShoppingBag,
  "order.status_changed": RefreshCw,
  "order.cancelled_by_customer": XCircle,
  "payment.mock_captured": FlaskConical,
  "payment.status_changed": CreditCard,
  "user.role_changed": ShieldCheck,
};

/** Customer-driven actions have no signed-in user (guest checkout). */
const CUSTOMER_ACTIONS = new Set(["order.placed", "order.cancelled_by_customer", "payment.mock_captured"]);

const str = (v: unknown) => (typeof v === "string" ? v : "");

export function ActivityRow({ entry }: Readonly<{ entry: ActivityEntry }>) {
  const t = useTranslations();
  const locale = useLocale();
  const storeCurrency = useStoreCurrency();
  const { log, orderNumber } = entry;
  const meta = log.metadata ?? {};

  const money = (v: unknown) =>
    typeof v === "number" || (typeof v === "string" && v !== "")
      ? new Intl.NumberFormat(locale, { style: "currency", currency: storeCurrency }).format(Number(v))
      : "";
  const has = (key: string) => t.has(key);
  const label = (group: string, value: unknown) =>
    has(`${group}.${str(value)}`) ? t(`${group}.${str(value)}`) : str(value);

  // Order number links to the Orders page, pre-filtered.
  const order = (): ReactNode =>
    orderNumber ? (
      <Link
        href={`/${locale}/dashboard/orders?q=${encodeURIComponent(orderNumber)}`}
        className="text-primary font-semibold hover:underline"
        dir="ltr"
      >
        {orderNumber}
      </Link>
    ) : (
      <span className="text-muted-foreground">{t("activityLogs.deletedOrder")}</span>
    );

  let text: ReactNode;
  switch (log.action) {
    case "order.placed":
      text = t.rich("activityLogs.actions.orderPlaced", {
        order,
        amount: money(meta.total),
        method: label("orders.paymentMethods", meta.method),
      });
      break;
    case "order.status_changed":
      text = t.rich("activityLogs.actions.orderStatus", {
        order,
        from: label("orders.status", meta.from),
        to: label("orders.status", meta.to),
      });
      break;
    case "order.cancelled_by_customer":
      text = t.rich("activityLogs.actions.orderCancelled", { order });
      break;
    case "payment.mock_captured":
      text = t.rich("activityLogs.actions.paymentCaptured", { order, amount: money(meta.amount) });
      break;
    case "payment.status_changed":
      text = t.rich("activityLogs.actions.paymentStatus", {
        order,
        from: label("orders.paymentStatuses", meta.from),
        to: label("orders.paymentStatuses", meta.to),
      });
      break;
    case "user.role_changed":
      text = t("activityLogs.actions.roleChanged", {
        user: entry.targetUser ?? t("activityLogs.unknownUser"),
        from: label("activityLogs.roles", meta.from),
        to: label("activityLogs.roles", meta.to),
      });
      break;
    default:
      text = <span dir="ltr">{log.action}</span>;
  }

  const actor =
    log.user?.full_name || log.user?.email ||
    t(CUSTOMER_ACTIONS.has(log.action) ? "activityLogs.customer" : "activityLogs.system");
  const Icon = ICONS[log.action] ?? Activity;

  return (
    <li className="flex items-start gap-4 py-4">
      <span className="bg-muted/70 text-primary flex size-10 shrink-0 items-center justify-center rounded-2xl">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-relaxed text-foreground">{text}</p>
        <p className="text-muted-foreground mt-1 text-xs">
          {actor} ·{" "}
          <time dateTime={log.created_at}>
            {new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
              new Date(log.created_at),
            )}
          </time>
        </p>
      </div>
    </li>
  );
}
