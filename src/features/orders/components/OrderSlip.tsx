"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/features/store/use-site-settings";
import { amountToCollect, formatMoney } from "@/lib/order-message";
import { getOrder } from "@/services/api/orders";
import { FALLBACK_STORE_NAME } from "@/storefront/lib/store-settings";
import { orderCustomer, orderLabel } from "./order-customer";

/**
 * Courier slip (A5/A4, black on white). Print CSS in admin globals.css shows only
 * `[data-print-slip]` and hides `[data-no-print]`; no PDF library.
 */
export function OrderSlip({ id }: { id: string }) {
  const t = useTranslations("orders.slip");
  const tOrders = useTranslations("orders");
  const locale = useLocale();
  const lang = locale === "ar" ? "ar" : "en";
  const { data: order, isLoading, error } = useQuery({
    queryKey: ["orders", "one", id],
    queryFn: () => getOrder(id),
  });
  const { data: settings } = useSiteSettings();

  if (isLoading) return <p className="text-muted-foreground p-6 text-sm">{t("loading")}</p>;
  if (error || !order) return <p className="p-6 text-sm text-red-600">{t("notFound")}</p>;

  const customer = orderCustomer(order);
  const a = order.shipping_address ?? {};
  const payment = order.payments?.[0];
  const collect = amountToCollect(order.total_amount, payment);
  const money = (n: number) => formatMoney(n, order.currency, lang);
  const storeName = settings?.name[lang] || settings?.name.en || FALLBACK_STORE_NAME;
  const storePhone = settings?.contact.phone || settings?.contact.whatsapp;
  const dt = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div data-no-print className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${locale}/dashboard/orders?q=${encodeURIComponent(orderLabel(order))}`}>
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden /> {t("back")}
          </Link>
        </Button>
        <Button size="sm" onClick={() => window.print()}>
          <Printer className="size-4" aria-hidden /> {t("print")}
        </Button>
      </div>

      <article
        data-print-slip
        className="space-y-5 rounded-xl border border-black/20 bg-white p-6 text-[13px] leading-relaxed text-black"
      >
        <header className="flex items-start justify-between gap-4 border-b-2 border-black pb-3">
          <div>
            <p className="text-xl font-bold">{storeName}</p>
            {storePhone && <p dir="ltr" className="text-start">{storePhone}</p>}
          </div>
          <div className="text-end">
            <p className="text-xs uppercase tracking-wider">{t("title")}</p>
            <p dir="ltr" className="font-mono text-2xl font-bold">{orderLabel(order)}</p>
            <p className="text-xs">{dt.format(new Date(order.created_at))}</p>
          </div>
        </header>

        <section>
          <h2 className="mb-1 text-xs font-bold uppercase tracking-wider">{t("recipient")}</h2>
          <p className="text-lg font-bold">{customer.name ?? "—"}</p>
          {customer.phone && <p dir="ltr" className="text-start text-lg font-semibold">{customer.phone}</p>}
          <p>{a.address ? String(a.address) : "—"}</p>
          <p>
            <strong>{t("zone")}:</strong>{" "}
            {[
              order.delivery_zone_name?.[locale === "ar" ? "ar" : "en"] ?? order.delivery_zone_name?.en,
              a.city,
              a.zip_code,
              a.country,
            ]
              .filter(Boolean)
              .join(", ") || "—"}
          </p>
        </section>

        <section>
          <h2 className="mb-1 text-xs font-bold uppercase tracking-wider">{t("items")}</h2>
          <table className="w-full border-collapse">
            <tbody>
              {order.order_items?.map((i) => (
                <tr key={i.id} className="border-b border-black/15">
                  <td className="w-12 py-1 font-bold tabular-nums">{i.quantity} ×</td>
                  <td className="py-1">
                    {i.product?.name ?? tOrders("unknownProduct")}
                    {i.variant_label && (
                      <strong> — {(locale === "ar" ? i.variant_label.ar : i.variant_label.en) ?? i.variant_label.en}</strong>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {order.notes && (
          <p className="border border-black/30 p-2">
            <strong>{t("notes")}:</strong> {order.notes}
          </p>
        )}

        <section className="flex items-center justify-between gap-4 border-2 border-black p-4">
          <span className="text-sm font-bold uppercase tracking-wider">
            {collect > 0 ? t("collect") : t("paid")}
          </span>
          <span className="text-3xl font-bold tabular-nums">{money(collect)}</span>
        </section>

        <footer className="flex justify-between gap-4 pt-6 text-xs">
          <span>{t("signature")}: ____________________</span>
          <span>{t("date")}: ____ / ____</span>
        </footer>
      </article>
    </div>
  );
}
