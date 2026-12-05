import { describe, expect, it } from "vitest";
import { amountToCollect, orderSummaryText, waNumber, whatsappLink } from "@/lib/order-message";
import { customerEmail, merchantEmail, type EmailOrder } from "@/server/order-email-templates";

const order: EmailOrder = {
  id: "o1",
  orderNumber: "BC-100042",
  locale: "en",
  customerName: "Sam <b>Lee</b>",
  email: "sam@example.com",
  phone: "+970 599 123 456",
  address: { address: "1 Main St", city: "Ramallah", country: "PS" },
  items: [{ name: "Watch", nameAr: "ساعة", quantity: 2, unitPrice: 50, subtotal: 100 }],
  shipping: 20,
  tax: 0,
  total: 120,
  currency: "ILS",
  payment: { method: "cash_on_delivery", status: "pending" },
  notes: null,
};
const store = { name: "Shop", whatsapp: "+970 599 000 111", siteUrl: "https://shop.test" };

describe("order message helpers", () => {
  it("normalises WhatsApp numbers to digits in international format", () => {
    expect(waNumber("+970 59-912 3456")).toBe("970599123456");
    expect(waNumber("00970599123456")).toBe("970599123456");
    expect(waNumber("123")).toBeNull();
    expect(whatsappLink("", "x")).toBeNull();
    expect(whatsappLink("+970599123456", "a b")).toBe("https://wa.me/970599123456?text=a%20b");
  });

  it("collects the total only for unpaid cash-on-delivery orders", () => {
    expect(amountToCollect(120, { method: "cash_on_delivery", status: "pending" })).toBe(120);
    expect(amountToCollect(120, { method: "cash_on_delivery", status: "paid" })).toBe(0);
    expect(amountToCollect(120, { method: "credit_card", status: "paid" })).toBe(0);
  });

  it("builds an Arabic summary with items and the amount to collect", () => {
    const text = orderSummaryText(
      { ...order, address: "1 Main St", city: "Ramallah", items: [{ name: "ساعة", quantity: 2 }], toCollect: 120 },
      "ar",
    );
    expect(text).toContain("طلب جديد BC-100042");
    expect(text).toContain("- 2 × ساعة");
    expect(text).toContain("المبلغ المطلوب عند التسليم");
  });
});

describe("order emails", () => {
  it("customer email: escapes order data and links to order tracking", () => {
    const mail = customerEmail(order, store);
    expect(mail.subject).toContain("BC-100042");
    expect(mail.html).not.toContain("<b>Lee</b>");
    expect(mail.html).toContain("Sam &lt;b&gt;Lee&lt;/b&gt;");
    expect(mail.html).toContain("https://shop.test/en/orders");
    expect(mail.html).toContain("To pay on delivery");
  });

  it("customer email follows the order language (Arabic, RTL, Arabic product names)", () => {
    const mail = customerEmail({ ...order, locale: "ar" }, store);
    expect(mail.html).toContain('dir="rtl"');
    expect(mail.html).toContain("ساعة");
    expect(mail.html).toContain("https://shop.test/ar/orders");
  });

  it("merchant email has a dashboard link and a ready wa.me link to the merchant's number", () => {
    const mail = merchantEmail(order, store, "ar");
    expect(mail.html).toContain("https://shop.test/ar/dashboard/orders?q=BC-100042");
    expect(mail.html).toContain("https://wa.me/970599000111?text=");
    expect(mail.text).toContain("BC-100042");
  });

  it("merchant email works without a WhatsApp number", () => {
    const mail = merchantEmail(order, { ...store, whatsapp: "" }, "en");
    expect(mail.html).not.toContain("wa.me");
  });
});
