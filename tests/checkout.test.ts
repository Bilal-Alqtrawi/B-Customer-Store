import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const rpc = vi.hoisted(() => vi.fn());
const readCart = vi.hoisted(() => vi.fn());
const writeCart = vi.hoisted(() => vi.fn());
const writeCustomer = vi.hoisted(() => vi.fn());
const allow = vi.hoisted(() => vi.fn(async () => true));
const notify = vi.hoisted(() => vi.fn());
const eqLocale = vi.hoisted(() => vi.fn(async () => ({ error: null as unknown })));
const update = vi.hoisted(() => vi.fn(() => ({ eq: eqLocale })));
const from = vi.hoisted(() => vi.fn(() => ({ update })));

vi.mock("@/server/supabase-server", () => ({ supabaseAdmin: () => ({ rpc, from }) }));
vi.mock("@/server/order-notify", () => ({ scheduleOrderNotifications: notify }));
vi.mock("@/server/cart-cookie", () => ({ readCart, writeCart }));
vi.mock("@/server/rate-limit", () => ({ rateLimit: allow }));
vi.mock("@/server/customer-cookie", () => ({
  readCustomer: async () => ({ v: 1, orders: [] }),
  writeCustomer,
  withOrder: (d: { orders: unknown[] }, id: string, email: string) => ({ ...d, orders: [{ id, email }] }),
}));
vi.mock("@/storefront/lib/supabase", () => ({ supabase: {} }));

const { placeOrderAction } = await import("@/server/actions/checkout");
const { authorizePayment } = await import("@/storefront/services/payments.service");

const PRODUCT = "11111111-1111-4111-8111-111111111111";
const ORDER = "22222222-2222-4222-8222-222222222222";

const form = {
  firstName: "Sam",
  lastName: "Lee",
  email: "Sam@Example.com",
  phone: "+1 555 010 2030",
  address: "1 Main St",
  city: "Town",
  zipCode: "12345",
  country: "US",
};

describe("placeOrderAction (guest checkout Server Action)", () => {
  beforeEach(() => {
    rpc.mockReset();
    writeCart.mockReset();
    writeCustomer.mockReset();
    notify.mockReset();
    update.mockClear();
    eqLocale.mockResolvedValue({ error: null });
    allow.mockResolvedValue(true);
    readCart.mockResolvedValue([{ productId: PRODUCT, quantity: 2 }]);
  });

  it("sends cart ids/quantities only: prices are never taken from the client", async () => {
    rpc.mockResolvedValueOnce({ data: { id: ORDER, order_number: "BC-100001" }, error: null });

    const res = await placeOrderAction({ ...form, paymentMethod: "cash_on_delivery" });

    expect(res.ok).toBe(true);
    const [fn, args] = rpc.mock.calls[0];
    expect(fn).toBe("place_guest_order");
    expect(args.p_items).toEqual([{ product_id: PRODUCT, variant_id: null, quantity: 2 }]);
    expect(JSON.stringify(args)).not.toMatch(/price|total|amount/i);
    expect(args.p_customer).toEqual({ name: "Sam Lee", email: "sam@example.com", phone: "+1 555 010 2030" });
    // Cash on delivery: no capture call.
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(writeCart).toHaveBeenCalledWith([]);
  });

  it("passes the chosen size/colour and delivery zone; the server prices them", async () => {
    const VARIANT = "33333333-3333-4333-8333-333333333333";
    const ZONE = "44444444-4444-4444-8444-444444444444";
    readCart.mockResolvedValueOnce([{ productId: PRODUCT, variantId: VARIANT, quantity: 1 }]);
    rpc.mockResolvedValueOnce({ data: { id: ORDER }, error: null });

    const res = await placeOrderAction({ ...form, paymentMethod: "cash_on_delivery", zoneId: ZONE });

    expect(res.ok).toBe(true);
    const [, args] = rpc.mock.calls[0];
    expect(args.p_items).toEqual([{ product_id: PRODUCT, variant_id: VARIANT, quantity: 1 }]);
    expect(args.p_zone_id).toBe(ZONE);
  });

  it("bank transfer: no mock capture, and a missing zone comes back as a field error", async () => {
    rpc.mockResolvedValueOnce({ data: { id: ORDER }, error: null });
    const ok = await placeOrderAction({ ...form, paymentMethod: "bank_transfer" });
    expect(ok.ok).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(1); // place_guest_order only

    rpc.mockResolvedValueOnce({ data: null, error: { code: "22023", message: "Delivery zone is required" } });
    const bad = await placeOrderAction({ ...form, paymentMethod: "cash_on_delivery" });
    expect(bad).toEqual({ ok: false, error: "invalid", fields: ["zoneId"] });
  });

  it("saves the checkout language and schedules the order emails", async () => {
    rpc.mockResolvedValueOnce({ data: { id: ORDER }, error: null });
    const res = await placeOrderAction({ ...form, paymentMethod: "cash_on_delivery", locale: "ar" });
    expect(res.ok).toBe(true);
    expect(from).toHaveBeenCalledWith("orders");
    expect(update).toHaveBeenCalledWith({ locale: "ar" });
    expect(eqLocale).toHaveBeenCalledWith("id", ORDER);
    expect(notify).toHaveBeenCalledWith(ORDER);
  });

  it("a failed locale save never fails a placed order", async () => {
    rpc.mockResolvedValueOnce({ data: { id: ORDER }, error: null });
    eqLocale.mockResolvedValueOnce({ error: { message: "column locale does not exist" } });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await placeOrderAction({ ...form, paymentMethod: "cash_on_delivery" });
    spy.mockRestore();
    expect(res.ok).toBe(true);
    expect(notify).toHaveBeenCalledWith(ORDER);
  });

  it("does not notify when the order was not placed", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "out of stock" } });
    await placeOrderAction({ ...form, paymentMethod: "cash_on_delivery" });
    expect(notify).not.toHaveBeenCalled();
  });

  it("rejects card numbers / CVV in payment data (strict schema)", async () => {
    const res = await placeOrderAction({
      ...form,
      paymentMethod: "credit_card",
      // @ts-expect-error: not allowed by the schema on purpose
      paymentData: { cardNumber: "4242424242424242", cvv: "123" },
    });
    expect(res).toEqual({ ok: false, error: "invalid", fields: ["paymentData"] });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("captures online payments and stores only the order + details in the cookie", async () => {
    rpc
      .mockResolvedValueOnce({ data: { id: ORDER }, error: null })
      .mockResolvedValueOnce({ data: { id: "p1", status: "paid" }, error: null });

    const res = await placeOrderAction({
      ...form,
      paymentMethod: "credit_card",
      paymentData: { maskedCard: "****-****-****-4242", cardholderName: "Sam Lee", expiryDate: "12/34" },
      paymentReference: "pi_abc",
    });

    expect(res.ok && res.payment?.status).toBe("paid");
    expect(rpc.mock.calls[1]).toEqual([
      "guest_confirm_mock_payment",
      { p_order_id: ORDER, p_email: "sam@example.com", p_reference: "pi_abc" },
    ]);
    const saved = JSON.stringify(writeCustomer.mock.calls[0][0]);
    expect(saved).toContain(ORDER);
    expect(saved).not.toMatch(/4242|cvv|card/i);
  });

  it("forgets contact/address when 'remember me' is off but keeps the order", async () => {
    rpc.mockResolvedValueOnce({ data: { id: ORDER }, error: null });
    await placeOrderAction({ ...form, paymentMethod: "cash_on_delivery", rememberMe: false });
    expect(writeCustomer.mock.calls[0][0]).toEqual({ v: 1, orders: [{ id: ORDER, email: "sam@example.com" }] });
  });

  it("returns field names for invalid input", async () => {
    const res = await placeOrderAction({ ...form, email: "nope", phone: "x", paymentMethod: "paypal" });
    expect(res).toMatchObject({ ok: false, error: "invalid" });
    expect(!res.ok && res.fields).toEqual(expect.arrayContaining(["email", "phone"]));
  });

  it("maps out-of-stock and empty cart", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "out of stock" } });
    expect(await placeOrderAction({ ...form, paymentMethod: "paypal" })).toEqual({ ok: false, error: "outOfStock" });

    readCart.mockResolvedValueOnce([]);
    expect(await placeOrderAction({ ...form, paymentMethod: "paypal" })).toEqual({ ok: false, error: "cartEmpty" });
  });

  it("is rate limited", async () => {
    allow.mockResolvedValueOnce(false);
    expect(await placeOrderAction({ ...form, paymentMethod: "paypal" })).toEqual({ ok: false, error: "rateLimited" });
  });
});

describe("authorizePayment (fake gateway, runs before placeOrder)", () => {
  it("requires card details for credit card payments", async () => {
    await expect(authorizePayment({ method: "credit_card" })).rejects.toThrow(/card details/i);
  });

  it("never returns the full card number or the CVV", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    vi.useFakeTimers();
    const pending = authorizePayment({
      method: "credit_card",
      cardData: { cardNumber: "4242424242424242", expiryDate: "12/30", cvv: "123", cardholderName: "Sam Lee" },
    });
    await vi.runAllTimersAsync();
    const safe = await pending;
    vi.useRealTimers();

    const text = JSON.stringify(safe);
    expect(text).not.toContain("4242424242424242");
    expect(text).not.toContain('123"');
    // Must match the checkout action schema / place_guest_order, or card orders are rejected as "invalid".
    expect(safe.maskedCard).toMatch(/^\*{4}-\*{4}-\*{4}-4242$/);
  });
});
