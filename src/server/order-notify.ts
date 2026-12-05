import "server-only";
import { after } from "next/server";
import { supabaseAdmin } from "@/server/supabase-server";
import { getStoreSettings } from "@/server/store-content";
import { FALLBACK_STORE_NAME } from "@/storefront/lib/store-settings";
import { getSiteUrl } from "@/storefront/lib/site";
import type { MessageLocale } from "@/lib/order-message";
import {
  customerEmail,
  merchantEmail,
  type EmailContent,
  type EmailOrder,
} from "@/server/order-email-templates";

/**
 * New-order emails, sent AFTER the checkout response (`after()`), so they never slow
 * down or fail an order. Provider: Resend (REST, no SDK). Env, all server only:
 *   RESEND_API_KEY         without it nothing is sent (logged once per order)
 *   EMAIL_FROM             "Store <orders@your-domain.com>" (domain verified in Resend)
 *   MERCHANT_NOTIFY_EMAIL  optional; else Store settings → contact email
 *   MERCHANT_EMAIL_LOCALE  optional en | ar (default ar)
 */

async function sendEmail(to: string, mail: EmailContent): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) throw new Error("RESEND_API_KEY / EMAIL_FROM not set");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: mail.subject, html: mail.html, text: mail.text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

interface OrderRow {
  id: string;
  order_number: string | null;
  locale: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  shipping_address: Record<string, string> | null;
  shipping_amount: number | string;
  tax_amount: number | string;
  total_amount: number | string;
  currency: string;
  notes: string | null;
  delivery_zone_name: { en?: string; ar?: string } | null;
  order_items: {
    variant_label: { en?: string; ar?: string } | null;
    quantity: number;
    unit_price: number | string;
    subtotal: number | string;
    product: { name: string; name_ar: string | null } | null;
  }[];
  payments: { method: string; status: string; created_at: string }[];
}

const withVariant = (name: string, label?: string) => (label ? `${name} (${label})` : name);

async function loadOrder(orderId: string): Promise<EmailOrder | null> {
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .select(
      `id, order_number, locale, customer_name, customer_email, customer_phone, shipping_address,
       shipping_amount, tax_amount, total_amount, currency, notes, delivery_zone_name,
       order_items ( quantity, unit_price, subtotal, variant_label, product:products ( name, name_ar ) ),
       payments ( method, status, created_at )`,
    )
    .eq("id", orderId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const o = data as unknown as OrderRow;
  const a = o.shipping_address ?? {};
  const payment = [...(o.payments ?? [])].sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
  return {
    id: o.id,
    orderNumber: o.order_number ?? o.id.slice(0, 8).toUpperCase(),
    locale: o.locale === "ar" ? "ar" : "en",
    customerName: o.customer_name ?? [a.first_name, a.last_name].filter(Boolean).join(" "),
    email: o.customer_email ?? a.email ?? "",
    phone: o.customer_phone ?? a.phone ?? "",
    // The delivery zone goes before the city ("Jerusalem · Beit Hanina").
    address: {
      address: a.address,
      city: [o.delivery_zone_name?.[o.locale === "ar" ? "ar" : "en"] ?? o.delivery_zone_name?.en, a.city]
        .filter(Boolean)
        .join(" · "),
      zip_code: a.zip_code,
      country: a.country,
    },
    items: o.order_items.map((i) => ({
      name: withVariant(i.product?.name ?? "—", i.variant_label?.en),
      nameAr: i.product?.name_ar || i.variant_label?.ar
        ? withVariant(i.product?.name_ar || i.product?.name || "—", i.variant_label?.ar || i.variant_label?.en)
        : null,
      quantity: i.quantity,
      unitPrice: Number(i.unit_price),
      subtotal: Number(i.subtotal),
    })),
    shipping: Number(o.shipping_amount),
    tax: Number(o.tax_amount),
    total: Number(o.total_amount),
    currency: o.currency,
    payment: payment ? { method: payment.method, status: payment.status } : null,
    notes: o.notes,
  };
}

export async function notifyNewOrder(orderId: string): Promise<void> {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[order-notify] RESEND_API_KEY not set: no order emails sent.");
    return;
  }
  const order = await loadOrder(orderId);
  if (!order) return;

  const settings = await getStoreSettings();
  const merchantLocale: MessageLocale = process.env.MERCHANT_EMAIL_LOCALE === "en" ? "en" : "ar";
  const storeFor = (l: MessageLocale) => ({
    name: settings.name[l] || settings.name.en || FALLBACK_STORE_NAME,
    whatsapp: settings.contact.whatsapp,
    siteUrl: getSiteUrl(),
  });

  const merchantTo = process.env.MERCHANT_NOTIFY_EMAIL || settings.contact.email;
  const jobs: Promise<void>[] = [];
  if (merchantTo) jobs.push(sendEmail(merchantTo, merchantEmail(order, storeFor(merchantLocale), merchantLocale)));
  if (order.email) jobs.push(sendEmail(order.email, customerEmail(order, storeFor(order.locale))));

  // One failed email must not stop the other.
  const results = await Promise.allSettled(jobs);
  for (const r of results) {
    if (r.status === "rejected") console.error("[order-notify]", order.orderNumber, (r.reason as Error).message);
  }
}

/** Runs `notifyNewOrder` after the response is sent. Never throws. */
export function scheduleOrderNotifications(orderId: string): void {
  const run = () =>
    notifyNewOrder(orderId).catch((e) => console.error("[order-notify]", (e as Error).message));
  try {
    after(run);
  } catch {
    // Outside a request scope (scripts/tests): fire and forget.
    void run();
  }
}
