import type { OrderStatus, PaymentStatus } from "@/types/commerce";
import type { SelectOption } from "@/components/shared/status-select";

/**
 * Allowed transitions. The DB enforces the same rules
 * (order_status_allowed / admin_set_payment_status in migration 004).
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["completed", "refunded"],
  completed: ["refunded"],
  cancelled: [],
  refunded: [],
};

export const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["paid", "failed"],
  failed: ["paid", "pending"],
  paid: ["refunded"],
  refunded: [],
};

/** Final states: the order can be deleted from the admin. */
export const isFinalOrderStatus = (s: OrderStatus) =>
  s === "cancelled" || s === "refunded";

const amber =
  "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20";
// Processing = brand bronze, shipped = deep teal (chart-2): distinct but on-palette.
const blue =
  "bg-[#f4ead6] text-[#7a5520] border-[#e3cfa6] dark:bg-[#c9a35a]/12 dark:text-[#ead7a8] dark:border-[#c9a35a]/25";
const indigo =
  "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/20";
const green =
  "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20";
const red =
  "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20";
const slate =
  "bg-stone-100 text-stone-600 border-stone-200 dark:bg-stone-500/10 dark:text-stone-400 dark:border-stone-500/20";

const ORDER_COLORS: Record<OrderStatus, string> = {
  pending: amber,
  processing: blue,
  shipped: indigo,
  delivered: green,
  completed: green,
  cancelled: red,
  refunded: slate,
};

const PAYMENT_COLORS: Record<PaymentStatus, string> = {
  pending: amber,
  paid: green,
  failed: red,
  refunded: slate,
};

export const orderStatusColor = (s: OrderStatus) => ORDER_COLORS[s];
export const paymentStatusColor = (s: PaymentStatus) => PAYMENT_COLORS[s];

/** Current status + the statuses it may move to. */
export function orderStatusOptions(
  current: OrderStatus,
  t: (key: string) => string,
): SelectOption[] {
  return [current, ...ORDER_TRANSITIONS[current]].map((value) => ({
    value,
    label: t(`orders.status.${value}`),
    colorClass: ORDER_COLORS[value],
  }));
}

export function paymentStatusOptions(
  current: PaymentStatus,
  t: (key: string) => string,
): SelectOption[] {
  return [current, ...PAYMENT_TRANSITIONS[current]].map((value) => ({
    value,
    label: t(`orders.paymentStatuses.${value}`),
    colorClass: PAYMENT_COLORS[value],
  }));
}
