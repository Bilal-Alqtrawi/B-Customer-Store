"use client";

import { useLocale, useTranslations } from "next-intl";
import { Mail, MapPin, Phone } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { GuestCustomer } from "@/types/commerce";
import { useCustomerOrders } from "@/features/orders/components";
import { orderStatusColor } from "@/features/orders/components/order-status.config";
import { orderLabel } from "@/features/orders/components/order-customer";
import { cn } from "@/lib/utils";
import { useStoreCurrency } from "@/features/store/use-site-settings";

/** Read-only: guest details come from their orders. */
export function CustomerDetailsSheet({
  customer,
  onClose,
}: {
  customer: GuestCustomer | null;
  onClose: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const storeCurrency = useStoreCurrency();
  const orders = useCustomerOrders(customer?.email ?? null);

  const money = new Intl.NumberFormat(locale, { style: "currency", currency: storeCurrency });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const a = customer?.last_address;
  const address = a ? [a.address, a.city, a.zip_code, a.country].filter(Boolean).join(", ") : null;

  return (
    <Sheet open={!!customer} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side={locale === "ar" ? "left" : "right"} className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b pb-4 text-start">
          <SheetTitle>{customer?.name || customer?.email}</SheetTitle>
          <SheetDescription>
            {customer && `${t("customers.firstOrder")} ${date.format(new Date(customer.first_order))}`}
          </SheetDescription>
        </SheetHeader>

        {customer && (
          <div className="flex flex-col gap-6 px-4 pb-6">
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5">
                <Mail className="text-muted-foreground size-4" />
                <a href={`mailto:${customer.email}`} className="hover:underline" dir="ltr">{customer.email}</a>
              </li>
              {customer.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone className="text-muted-foreground size-4" />
                  <a href={`tel:${customer.phone}`} className="hover:underline" dir="ltr">{customer.phone}</a>
                </li>
              )}
              {address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="text-muted-foreground mt-0.5 size-4" />
                  <span>{address}</span>
                </li>
              )}
            </ul>

            <section className="space-y-3 border-t pt-4">
              <div className="flex items-baseline justify-between">
                <h4 className="text-sm font-semibold">{t("common.orders")}</h4>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {t("customers.totalSpent")}: {money.format(customer.total_spent)}
                </span>
              </div>
              {orders.isLoading ? (
                <Skeleton className="h-24 w-full rounded-lg" />
              ) : !orders.data?.length ? (
                <p className="text-muted-foreground text-sm">{t("customers.noOrders")}</p>
              ) : (
                <ul className="divide-y rounded-lg border">
                  {orders.data.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <div>
                        <p className="font-mono text-xs" dir="ltr">{orderLabel(o)}</p>
                        <p className="text-muted-foreground text-xs">{date.format(new Date(o.created_at))}</p>
                      </div>
                      <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", orderStatusColor(o.status))}>
                        {t(`orders.status.${o.status}`)}
                      </span>
                      <span className="tabular-nums">{money.format(o.total_amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
