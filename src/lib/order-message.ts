/**
 * Plain-text order summary + wa.me links. Pure: used by the admin order sheet (client)
 * and by the order emails (server).
 */

export type MessageLocale = "en" | "ar";

export interface OrderSummaryInput {
  orderNumber: string;
  customerName: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  items: { name: string; quantity: number }[];
  total: number;
  currency: string;
  /** Amount the courier collects (0 when already paid). */
  toCollect: number;
  notes?: string | null;
}

const LABELS = {
  en: {
    newOrder: "New order",
    customer: "Customer",
    phone: "Phone",
    address: "Address",
    items: "Items",
    total: "Total",
    collect: "Collect on delivery",
    paid: "Already paid",
    notes: "Notes",
  },
  ar: {
    newOrder: "طلب جديد",
    customer: "الزبون",
    phone: "الهاتف",
    address: "العنوان",
    items: "المنتجات",
    total: "الإجمالي",
    collect: "المبلغ المطلوب عند التسليم",
    paid: "مدفوع مسبقاً",
    notes: "ملاحظات",
  },
} as const;

export function formatMoney(amount: number, currency: string, locale: MessageLocale): string {
  try {
    return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** Multi-line summary for WhatsApp / plain-text email. */
export function orderSummaryText(o: OrderSummaryInput, locale: MessageLocale): string {
  const L = LABELS[locale];
  const money = (n: number) => formatMoney(n, o.currency, locale);
  const where = [o.address, o.city].filter(Boolean).join(locale === "ar" ? "، " : ", ");
  const lines: (string | null)[] = [
    `${L.newOrder} ${o.orderNumber}`,
    o.customerName ? `${L.customer}: ${o.customerName}` : null,
    o.phone ? `${L.phone}: ${o.phone}` : null,
    where ? `${L.address}: ${where}` : null,
    "",
    `${L.items}:`,
    ...o.items.map((i) => `- ${i.quantity} × ${i.name}`),
    "",
    `${L.total}: ${money(o.total)}`,
    o.toCollect > 0 ? `${L.collect}: ${money(o.toCollect)}` : L.paid,
    o.notes ? `${L.notes}: ${o.notes}` : null,
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}

/**
 * wa.me wants the number in international format, digits only ("970599123456").
 * Accepts "+970 59-912 3456" and "00970…". Returns null when there are too few digits.
 */
export function waNumber(raw: string | null | undefined): string | null {
  let digits = (raw ?? "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  return digits.length >= 8 ? digits : null;
}

export function whatsappLink(number: string | null | undefined, text: string): string | null {
  const n = waNumber(number);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
}

/** COD orders that are not paid yet: the courier collects the full total. */
export function amountToCollect(
  total: number,
  payment: { method?: string | null; status?: string | null } | null | undefined,
): number {
  if (!payment) return total;
  return payment.method === "cash_on_delivery" && payment.status !== "paid" ? total : 0;
}
