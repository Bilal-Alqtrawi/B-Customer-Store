"use client";

import Link from "next/link";
import { MessageCircle, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/features/store/use-site-settings";
import { amountToCollect, orderSummaryText, whatsappLink } from "@/lib/order-message";
import type { Order } from "@/types/commerce";
import { orderCustomer, orderLabel } from "./order-customer";

/** "Send to my WhatsApp" (merchant's own number from Store settings) + "Print slip". */
export function OrderQuickActions({
  order,
  locale,
  t,
}: {
  order: Order;
  locale: string;
  t: (key: string) => string;
}) {
  const { data: settings } = useSiteSettings();
  const lang = locale === "ar" ? "ar" : "en";
  const customer = orderCustomer(order);
  const a = order.shipping_address ?? {};

  const summary = orderSummaryText(
    {
      orderNumber: orderLabel(order),
      customerName: customer.name,
      phone: customer.phone,
      address: a.address ? String(a.address) : null,
      city: a.city ? String(a.city) : null,
      items: (order.order_items ?? []).map((i) => ({
        name: i.product?.name ?? t("orders.unknownProduct"),
        quantity: i.quantity,
      })),
      total: order.total_amount,
      currency: order.currency,
      toCollect: amountToCollect(order.total_amount, order.payments?.[0]),
      notes: order.notes,
    },
    lang,
  );
  const wa = whatsappLink(settings?.contact.whatsapp, summary);

  return (
    <div className="flex flex-wrap gap-2">
      {wa ? (
        <Button asChild size="sm" variant="outline">
          <a href={wa} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-4" aria-hidden /> {t("orders.live.sendWhatsapp")}
          </a>
        </Button>
      ) : (
        <Button asChild size="sm" variant="ghost" title={t("orders.live.noWhatsappHint")}>
          <Link href={`/${locale}/dashboard/store/settings`}>
            <MessageCircle className="size-4" aria-hidden /> {t("orders.live.setWhatsapp")}
          </Link>
        </Button>
      )}
      <Button asChild size="sm" variant="outline">
        <Link href={`/${locale}/dashboard/orders/${order.id}/print`} target="_blank">
          <Printer className="size-4" aria-hidden /> {t("orders.slip.print")}
        </Link>
      </Button>
    </div>
  );
}
