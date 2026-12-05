/**
 * Order email content (customer confirmation + merchant alert). Pure, so it can be tested;
 * sending lives in `order-notify.ts`. Text comes from `emails.*` in the store locale JSON.
 * Every value from the order is HTML-escaped.
 */
import en from "@/storefront/i18n/locales/en.json";
import ar from "@/storefront/i18n/locales/ar.json";
import {
  amountToCollect,
  formatMoney,
  orderSummaryText,
  whatsappLink,
  type MessageLocale,
} from "@/lib/order-message";

export interface EmailOrder {
  id: string;
  orderNumber: string;
  locale: MessageLocale;
  customerName: string;
  email: string;
  phone: string;
  address: { address?: string; city?: string; zip_code?: string; country?: string };
  items: { name: string; nameAr?: string | null; quantity: number; unitPrice: number; subtotal: number }[];
  shipping: number;
  tax: number;
  total: number;
  currency: string;
  payment: { method: string; status: string } | null;
  notes?: string | null;
}

export interface EmailStore {
  name: string;
  whatsapp: string;
  /** e.g. https://shop.example.com (no trailing slash) */
  siteUrl: string;
}

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const DICT = { en: en.emails, ar: ar.emails };
const METHODS = { en: en.orders.method, ar: ar.orders.method } as Record<MessageLocale, Record<string, string>>;

type EmailKey = keyof typeof en.emails;

function t(locale: MessageLocale, key: EmailKey, vars: Record<string, string> = {}): string {
  return DICT[locale][key].replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? "");
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const itemName = (i: EmailOrder["items"][number], locale: MessageLocale) =>
  (locale === "ar" && i.nameAr) || i.name;

function addressLine(o: EmailOrder): string {
  const a = o.address;
  return [a.address, a.city, a.zip_code, a.country].filter(Boolean).join(", ");
}

function layout(locale: MessageLocale, store: string, body: string): string {
  const dir = locale === "ar" ? "rtl" : "ltr";
  const align = locale === "ar" ? "right" : "left";
  return `<!doctype html><html lang="${locale}" dir="${dir}"><body style="margin:0;background:#fbf8f2;font-family:Arial,Helvetica,sans-serif;color:#100d0a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fbf8f2;padding:24px 0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid #e8dfcf;border-radius:12px;text-align:${align}">
<tr><td style="background:#100d0a;color:#c9a35a;padding:18px 24px;font-size:20px;font-weight:bold;border-radius:12px 12px 0 0">${escapeHtml(store)}</td></tr>
<tr><td style="padding:24px;font-size:14px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:16px 24px;color:#8a7f70;font-size:12px;border-top:1px solid #eee">${escapeHtml(t(locale, "footer", { store }))}</td></tr>
</table></td></tr></table></body></html>`;
}

function itemsTable(o: EmailOrder, locale: MessageLocale): string {
  const money = (n: number) => escapeHtml(formatMoney(n, o.currency, locale));
  const subtotal = o.items.reduce((s, i) => s + i.subtotal, 0);
  const rows = o.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 0;border-bottom:1px solid #f1ece2">${i.quantity} × ${escapeHtml(itemName(i, locale))}</td><td style="padding:6px 0;border-bottom:1px solid #f1ece2;white-space:nowrap" align="${locale === "ar" ? "left" : "right"}">${money(i.subtotal)}</td></tr>`,
    )
    .join("");
  const line = (label: string, value: number, bold = false) =>
    `<tr><td style="padding:4px 0;${bold ? "font-weight:bold;font-size:16px" : "color:#5b5246"}">${escapeHtml(label)}</td><td style="padding:4px 0;white-space:nowrap;${bold ? "font-weight:bold;font-size:16px" : ""}" align="${locale === "ar" ? "left" : "right"}">${money(value)}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px">${rows}
${line(t(locale, "subtotal"), subtotal)}${line(t(locale, "shipping"), o.shipping)}${o.tax ? line(t(locale, "tax"), o.tax) : ""}${line(t(locale, "total"), o.total, true)}</table>`;
}

function paymentLine(o: EmailOrder, locale: MessageLocale): string {
  const method = o.payment ? (METHODS[locale][o.payment.method] ?? o.payment.method) : METHODS[locale].cash_on_delivery;
  const collect = amountToCollect(o.total, o.payment);
  const state =
    collect > 0
      ? `${t(locale, "toCollect")}: <strong>${escapeHtml(formatMoney(collect, o.currency, locale))}</strong>`
      : t(locale, "paid");
  return `<p style="margin:0 0 16px"><strong>${escapeHtml(t(locale, "payment"))}:</strong> ${escapeHtml(method)} · ${state}</p>`;
}

const button = (href: string, label: string, bg = "#100d0a", fg = "#ffffff") =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;background:${bg};color:${fg};text-decoration:none;padding:10px 18px;border-radius:999px;font-weight:bold;margin:4px 0">${escapeHtml(label)}</a>`;

/** Confirmation for the customer, in the language they used at checkout. */
export function customerEmail(o: EmailOrder, store: EmailStore): EmailContent {
  const L = o.locale;
  const trackUrl = `${store.siteUrl}/${L}/orders`;
  const body = `<p style="margin:0 0 12px">${escapeHtml(t(L, "greeting", { name: o.customerName }))}</p>
<p style="margin:0 0 16px">${escapeHtml(t(L, "intro"))}</p>
<p style="margin:0 0 8px"><strong>${escapeHtml(t(L, "orderNumber"))}:</strong> <span dir="ltr">${escapeHtml(o.orderNumber)}</span></p>
<h3 style="margin:16px 0 4px;font-size:15px">${escapeHtml(t(L, "items"))}</h3>
${itemsTable(o, L)}
${paymentLine(o, L)}
<h3 style="margin:16px 0 4px;font-size:15px">${escapeHtml(t(L, "deliverTo"))}</h3>
<p style="margin:0 0 16px">${escapeHtml(o.customerName)}<br><span dir="ltr">${escapeHtml(o.phone)}</span><br>${escapeHtml(addressLine(o))}</p>
<p style="margin:16px 0 4px">${button(trackUrl, t(L, "track"))}</p>
<p style="margin:0;color:#8a7f70;font-size:12px">${escapeHtml(t(L, "trackHint"))}</p>`;

  const text = [
    t(L, "greeting", { name: o.customerName }),
    t(L, "intro"),
    `${t(L, "orderNumber")}: ${o.orderNumber}`,
    "",
    ...o.items.map((i) => `- ${i.quantity} × ${itemName(i, L)}`),
    `${t(L, "total")}: ${formatMoney(o.total, o.currency, L)}`,
    "",
    `${t(L, "track")}: ${trackUrl}`,
  ].join("\n");

  return {
    subject: t(L, "customerSubject", { orderNumber: o.orderNumber, store: store.name }),
    html: layout(L, store.name, body),
    text,
  };
}

/** Alert for the merchant, with a dashboard link and a ready "send to my WhatsApp" link. */
export function merchantEmail(o: EmailOrder, store: EmailStore, locale: MessageLocale): EmailContent {
  const L = locale;
  const summary = orderSummaryText(
    {
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      phone: o.phone,
      address: o.address.address ?? null,
      city: o.address.city ?? null,
      items: o.items.map((i) => ({ name: itemName(i, L), quantity: i.quantity })),
      total: o.total,
      currency: o.currency,
      toCollect: amountToCollect(o.total, o.payment),
      notes: o.notes,
    },
    L,
  );
  const wa = whatsappLink(store.whatsapp, summary);
  const dashboardUrl = `${store.siteUrl}/${L}/dashboard/orders?q=${encodeURIComponent(o.orderNumber)}`;

  const body = `<p style="margin:0 0 16px">${escapeHtml(t(L, "merchantIntro"))}</p>
<p style="margin:0 0 8px"><strong>${escapeHtml(t(L, "orderNumber"))}:</strong> <span dir="ltr">${escapeHtml(o.orderNumber)}</span></p>
<p style="margin:0 0 8px"><strong>${escapeHtml(t(L, "customer"))}:</strong> ${escapeHtml(o.customerName)} · <span dir="ltr">${escapeHtml(o.phone)}</span> · ${escapeHtml(o.email)}</p>
<p style="margin:0 0 16px">${escapeHtml(addressLine(o))}</p>
${itemsTable(o, L)}
${paymentLine(o, L)}
${o.notes ? `<p style="margin:0 0 16px;background:#f6f1e7;padding:8px 12px;border-radius:8px"><strong>${escapeHtml(t(L, "notes"))}:</strong> ${escapeHtml(o.notes)}</p>` : ""}
<p style="margin:8px 0">${button(dashboardUrl, t(L, "openDashboard"))} ${wa ? button(wa, t(L, "sendWhatsapp"), "#25d366") : ""}</p>`;

  return {
    subject: t(L, "merchantSubject", {
      orderNumber: o.orderNumber,
      total: formatMoney(o.total, o.currency, L),
    }),
    html: layout(L, store.name, body),
    text: `${summary}\n\n${dashboardUrl}${wa ? `\n\n${wa}` : ""}`,
  };
}
