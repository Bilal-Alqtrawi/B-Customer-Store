"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { DeleteDialog } from "@/components/shared/delete-dialog";
import { Input } from "@/components/ui/input";
import type { Order, OrderStatus, PaymentStatus } from "@/types/commerce";

import {
  useOrders,
  useSetOrderStatus,
  useSetPaymentStatus,
  useDeleteOrder,
} from ".";
import { OrderRow } from "./OrderRow";
import { OrderDetailsSheet } from "./OrderDetailsSheet";
import { StatusChangeDialog } from "./StatusChangeDialog";
import { orderCustomer } from "./order-customer";
import OrdersSkeleton from "./OrdersSkeleton";
import { useStoreCurrency } from "@/features/store/use-site-settings";

const FILTERS: ("all" | OrderStatus)[] = [
  "all",
  "pending",
  "processing",
  "shipped",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
];

/** Transitions that need a confirmation (and maybe a tracking number). */
const CONFIRM: OrderStatus[] = ["shipped", "cancelled", "refunded"];

export function OrdersView() {
  const { data: orders = [], isLoading, error } = useOrders();
  const statusMutation = useSetOrderStatus();
  const paymentMutation = useSetPaymentStatus();
  const deleteMutation = useDeleteOrder();
  const isPending =
    statusMutation.isPending || paymentMutation.isPending || deleteMutation.isPending;

  const t = useTranslations();
  const locale = useLocale();

  // `?q=BC-100004` (links from the activity log) pre-fills the search.
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [pendingChange, setPendingChange] = useState<{
    order: Order;
    status: OrderStatus;
  } | null>(null);

  const storeCurrency = useStoreCurrency();
  const currency = useMemo(
    () => new Intl.NumberFormat(locale, { style: "currency", currency: storeCurrency }),
    [locale, storeCurrency],
  );
  const dt = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }),
    [locale],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!q) return true;
      const c = orderCustomer(o);
      return [o.id, o.order_number, c.name, c.email, c.phone].some((v) => v?.toLowerCase().includes(q));
    });
  }, [orders, search, filter]);

  // Derive from the list so the sheet refreshes after mutations.
  const selectedOrder = orders.find((o) => o.id === selectedId) ?? null;

  const applyStatus = (id: string, status: OrderStatus, trackingNumber?: string) => {
    statusMutation.mutate(
      { id, status, trackingNumber },
      {
        onSuccess: () => {
          toast.success(t("orders.statusUpdated"));
          setPendingChange(null);
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  const handleStatusChange = (order: Order, status: OrderStatus) => {
    if (status === order.status) return;
    if (CONFIRM.includes(status)) setPendingChange({ order, status });
    else applyStatus(order.id, status);
  };

  const handlePaymentStatusChange = (paymentId: string, status: PaymentStatus) => {
    paymentMutation.mutate(
      { paymentId, status },
      {
        onSuccess: () => toast.success(t("orders.paymentStatusUpdated")),
        onError: (err) => toast.error(err.message),
      },
    );
  };

  if (isLoading) return <OrdersSkeleton />;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <PageHeader title={t("orders.title")} description={t("orders.subtitle")} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="text-muted-foreground absolute start-3 top-1/2 size-4 -translate-y-1/2" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("orders.searchPlaceholder")}
            className="ps-9"
          />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label={t("orders.statusLabel")}>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors " +
                (filter === f
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/60 hover:bg-muted")
              }
            >
              {f === "all" ? t("common.all") : t(`orders.status.${f}`)}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="text-destructive py-12 text-center">{error.message}</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={t("orders.noOrders")}
          description={t("orders.noOrdersDescription")}
        />
      ) : (
        <div className="surface-premium overflow-hidden rounded-2xl border border-border/50 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-start text-sm">
              <thead>
                <tr className="bg-muted/40 border-b border-border/60 text-muted-foreground text-xs uppercase tracking-wider">
                  <th className="px-4 py-3.5 text-start font-semibold">{t("common.customer")}</th>
                  <th className="px-4 py-3.5 text-start font-semibold">{t("common.total")}</th>
                  <th className="px-4 py-3.5 text-start font-semibold">{t("orders.statusLabel")}</th>
                  <th className="px-4 py-3.5 text-start font-semibold">{t("orders.paymentStatus")}</th>
                  <th className="px-4 py-3.5 text-start font-semibold">{t("common.date")}</th>
                  <th className="w-28 px-4 py-3.5 text-end font-semibold">{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filtered.map((o) => (
                  <OrderRow
                    key={o.id}
                    order={o}
                    t={t}
                    currency={currency}
                    dt={dt}
                    isPending={isPending}
                    onView={(order) => setSelectedId(order.id)}
                    onDelete={setDeleteId}
                    onStatusChange={handleStatusChange}
                    onPaymentStatusChange={handlePaymentStatusChange}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OrderDetailsSheet
        order={selectedOrder}
        onClose={() => setSelectedId(null)}
        t={t}
        locale={locale}
        currency={currency}
        dt={dt}
      />

      <StatusChangeDialog
        change={pendingChange}
        isPending={statusMutation.isPending}
        onCancel={() => setPendingChange(null)}
        onConfirm={(trackingNumber) =>
          pendingChange &&
          applyStatus(pendingChange.order.id, pendingChange.status, trackingNumber)
        }
      />

      <DeleteDialog
        isOpen={!!deleteId}
        onConfirm={() =>
          deleteId &&
          deleteMutation.mutate(deleteId, {
            onSuccess: () => {
              toast.success(t("orders.deleteSuccess"));
              setDeleteId(null);
            },
            onError: (err) => toast.error(err.message),
          })
        }
        isPending={deleteMutation.isPending}
        onClose={() => setDeleteId(null)}
        title={t("orders.deleteOrder")}
        description={t("orders.confirmDelete")}
      />
    </div>
  );
}
