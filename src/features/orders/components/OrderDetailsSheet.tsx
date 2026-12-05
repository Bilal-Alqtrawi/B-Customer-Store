"use client";

import { useState } from "react";
import { CreditCard, MapPin, ShoppingBag, Truck, User } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/commerce";
import { useUpdateOrderNotes } from ".";
import { orderCustomer, orderLabel } from "./order-customer";
import { orderStatusColor, paymentStatusColor } from "./order-status.config";
import { isTestPayment } from "@/services/api/settings";
import { OrderQuickActions } from "./OrderQuickActions";
import { TransferReceiptPanel } from "./TransferReceiptPanel";

interface OrderDetailsSheetProps {
  order: Order | null;
  onClose: () => void;
  t: (key: string, values?: Record<string, string | number>) => string;
  locale: string;
  currency: Intl.NumberFormat;
  dt: Intl.DateTimeFormat;
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof User;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2 border-t pt-4 first:border-0 first:pt-0">
      <h4 className="text-muted-foreground flex items-center gap-1.5 text-xs font-semibold">
        <Icon className="size-3.5" aria-hidden /> {title}
      </h4>
      {children}
    </section>
  );
}

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", className)}>
      {children}
    </span>
  );
}

export function OrderDetailsSheet({
  order,
  onClose,
  t,
  locale,
  currency,
  dt,
}: OrderDetailsSheetProps) {
  const customer = order ? orderCustomer(order) : null;
  const address = order?.shipping_address ?? {};
  const payment = order?.payments?.[0];
  const subtotal =
    order?.order_items?.reduce((sum, i) => sum + i.subtotal, 0) ?? 0;
  const maskedCard =
    typeof payment?.payment_data?.maskedCard === "string"
      ? payment.payment_data.maskedCard
      : null;

  return (
    <Sheet open={!!order} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="w-full overflow-y-auto sm:max-w-md"
        side={locale === "ar" ? "left" : "right"}
      >
        <SheetHeader className="border-b pb-4 text-start">
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="size-5 text-primary" />
            {t("orders.orderDetails")} {order && <span dir="ltr">{orderLabel(order)}</span>}
          </SheetTitle>
          <SheetDescription>{order && dt.format(new Date(order.created_at))}</SheetDescription>
        </SheetHeader>

        {order && customer && (
          <div className="flex flex-col gap-4 px-4 pb-6 text-sm">
            <div className="flex flex-wrap gap-2">
              <Pill className={orderStatusColor(order.status)}>
                {t(`orders.status.${order.status}`)}
              </Pill>
              {payment && (
                <Pill className={paymentStatusColor(payment.status)}>
                  {t(`orders.paymentStatuses.${payment.status}`)}
                </Pill>
              )}
              {isTestPayment(payment?.payment_data) && (
                <Pill className="border-amber-300 bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                  {t("payments.testBadge")}
                </Pill>
              )}
            </div>

            <OrderQuickActions order={order} locale={locale} t={t} />

            <Section icon={User} title={t("orders.customerData")}>
              <p className="font-medium">{customer.name ?? t("dashboard.unknownCustomer")}</p>
              {customer.email && <p className="text-muted-foreground text-xs">{customer.email}</p>}
              {customer.phone && <p className="text-muted-foreground text-xs">{customer.phone}</p>}
            </Section>

            <Section icon={MapPin} title={t("orders.shippingAddressDetails")}>
              <div className="text-muted-foreground space-y-0.5 text-xs">
                {order.delivery_zone_name && (
                  <p className="text-foreground font-semibold">
                    {t("orders.deliveryZone")}:{" "}
                    {(locale === "ar" ? order.delivery_zone_name.ar : order.delivery_zone_name.en) ?? order.delivery_zone_name.en}
                  </p>
                )}
                {address.address && <p>{String(address.address)}</p>}
                <p>
                  {[address.city, address.zip_code, address.country].filter(Boolean).join(", ") || "—"}
                </p>
              </div>
              {order.notes && (
                <p className="rounded-lg bg-muted/60 p-2 text-xs">
                  <strong>{t("orders.customerNote")}:</strong> {order.notes}
                </p>
              )}
            </Section>

            <Section icon={ShoppingBag} title={`${t("orders.items")} (${order.order_items?.length ?? 0})`}>
              <ul className="divide-y">
                {order.order_items?.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                    <div className="flex min-w-0 items-center gap-3">
                      {item.product?.image_urls?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.product.image_urls[0]}
                          alt=""
                          className="size-10 shrink-0 rounded-lg border object-cover"
                        />
                      ) : (
                        <div className="size-10 shrink-0 rounded-lg bg-muted" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium">
                          {item.product?.name ?? t("orders.unknownProduct")}
                        </p>
                        {item.variant_label && (
                          <p className="text-foreground/80 text-xs font-semibold">
                            {(locale === "ar" ? item.variant_label.ar : item.variant_label.en) ?? item.variant_label.en}
                          </p>
                        )}
                        <p className="text-muted-foreground text-xs tabular-nums">
                          {item.quantity} × {currency.format(item.unit_price)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium tabular-nums">
                      {currency.format(item.subtotal)}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="space-y-1 rounded-xl bg-muted/40 p-3 text-xs tabular-nums">
                {[
                  [t("orders.subtotal"), subtotal],
                  [t("orders.shipping"), order.shipping_amount],
                  ...(order.tax_amount ? [[t("orders.tax"), order.tax_amount] as const] : []),
                  ...(order.discount_amount ? [[t("orders.discount"), -order.discount_amount] as const] : []),
                ].map(([label, value]) => (
                  <div key={String(label)} className="flex justify-between">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd>{currency.format(Number(value))}</dd>
                  </div>
                ))}
                <div className="flex justify-between border-t pt-1 text-sm font-semibold">
                  <dt>{t("orders.invoiceTotal")}</dt>
                  <dd>{currency.format(order.total_amount)}</dd>
                </div>
              </dl>
            </Section>

            {payment && (
              <Section icon={CreditCard} title={t("orders.payment")}>
                <div className="text-muted-foreground space-y-0.5 text-xs">
                  <p>{t(`orders.paymentMethods.${payment.method}`)}{maskedCard ? ` · ${maskedCard}` : ""}</p>
                  {payment.transaction_id && <p className="font-mono">{payment.transaction_id}</p>}
                </div>
                {payment.method === "bank_transfer" && <TransferReceiptPanel payment={payment} t={t} />}
              </Section>
            )}

            <Section icon={Truck} title={t("orders.shippingInfo")}>
              <div className="text-muted-foreground space-y-0.5 text-xs">
                <p>{t("orders.trackingNumber")}: {order.tracking_number || "—"}</p>
                {order.shipped_at && <p>{t("orders.shippedAt")}: {dt.format(new Date(order.shipped_at))}</p>}
                {order.delivered_at && <p>{t("orders.deliveredAt")}: {dt.format(new Date(order.delivered_at))}</p>}
              </div>
            </Section>

            {/* Keyed so the draft resets when another order or new saved notes arrive. */}
            <AdminNotes key={`${order.id}:${order.admin_notes ?? ""}`} order={order} t={t} />
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function AdminNotes({
  order,
  t,
}: {
  order: Order;
  t: OrderDetailsSheetProps["t"];
}) {
  const notesMutation = useUpdateOrderNotes();
  const [notes, setNotes] = useState(order.admin_notes ?? "");

  const save = () =>
    notesMutation.mutate(
      { id: order.id, admin_notes: notes.trim() || null },
      {
        onSuccess: () => toast.success(t("common.saveSuccess")),
        onError: (err) => toast.error(err.message),
      },
    );

  return (
    <section className="space-y-2 border-t pt-4">
      <label htmlFor="admin-notes" className="text-muted-foreground text-xs font-semibold">
        {t("orders.adminNotes")}
      </label>
      <Textarea
        id="admin-notes"
        value={notes}
        maxLength={2000}
        onChange={(e) => setNotes(e.target.value)}
        rows={3}
      />
      <Button
        type="button"
        size="sm"
        onClick={save}
        disabled={notesMutation.isPending || notes === (order.admin_notes ?? "")}
      >
        {notesMutation.isPending ? t("common.saving") : t("common.save")}
      </Button>
    </section>
  );
}
