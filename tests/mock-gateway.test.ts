import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/storefront/lib/supabase", () => ({ supabase: {} }));

import {
  TEST_CARDS,
  checkTestCard,
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isExpired,
  luhnValid,
} from "@/storefront/lib/mock-gateway";

const { authorizePayment, PaymentDeclinedError } = await import(
  "@/storefront/services/payments.service"
);

const card = (cardNumber: string, extra: Partial<Record<string, string>> = {}) => ({
  cardNumber,
  expiryDate: "12/34",
  cvv: "123",
  cardholderName: "Test User",
  ...extra,
});

/** Runs authorizePayment with fake timers (it waits like a real gateway). */
async function authorize(input: Parameters<typeof authorizePayment>[0]) {
  vi.useFakeTimers();
  const pending = authorizePayment(input);
  const settled = pending.then(
    (value) => ({ value, error: null as unknown }),
    (error: unknown) => ({ value: null, error }),
  );
  await vi.runAllTimersAsync();
  return settled;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("mock gateway helpers", () => {
  it("every test card passes the Luhn check", () => {
    for (const c of TEST_CARDS) expect(luhnValid(c.number)).toBe(true);
  });

  it("rejects bad Luhn numbers", () => {
    expect(luhnValid("4242 4242 4242 4241")).toBe(false);
    expect(luhnValid("123")).toBe(false);
  });

  it("formats card number and expiry while typing", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatExpiry("1230")).toBe("12/30");
    expect(digitsOnly("12/30")).toBe("1230");
  });

  it("treats a card as valid through its expiry month", () => {
    const now = new Date(2026, 11, 15); // Dec 2026
    expect(isExpired("12/26", now)).toBe(false);
    expect(isExpired("11/26", now)).toBe(true);
    expect(isExpired("13/30", now)).toBe(true);
  });

  it("refuses real (non-test) cards in test mode", () => {
    // A Luhn-valid number that is not in TEST_CARDS.
    expect(checkTestCard(card("4111 1111 1111 1111"))).toEqual({ ok: false, error: "not_test_card" });
  });

  it("maps each test card to its outcome", () => {
    for (const c of TEST_CARDS) {
      expect(checkTestCard(card(c.number))).toEqual({ ok: true, outcome: c.outcome });
    }
  });
});

describe("authorizePayment (mock gateway)", () => {
  it("approves 4242 and never returns the card number or CVV", async () => {
    const { value, error } = await authorize({ method: "credit_card", cardData: card("4242424242424242") });
    expect(error).toBeNull();
    const text = JSON.stringify(value);
    expect(text).not.toContain("4242424242424242");
    expect(text).not.toContain('"123"');
    expect(value).toMatchObject({ mode: "test", gateway: "mock", maskedCard: "****-****-****-4242" });
  });

  it("declines with the card's error code", async () => {
    const { error } = await authorize({ method: "credit_card", cardData: card("4000000000000002") });
    expect(error).toBeInstanceOf(PaymentDeclinedError);
    expect((error as InstanceType<typeof PaymentDeclinedError>).code).toBe("card_declined");
  });

  it("asks for 3-D Secure and follows the answer", async () => {
    const ok = await authorize({
      method: "credit_card",
      cardData: card("4000002500003155"),
      confirm3ds: async () => true,
    });
    expect(ok.error).toBeNull();

    const denied = await authorize({
      method: "credit_card",
      cardData: card("4000002500003155"),
      confirm3ds: async () => false,
    });
    expect((denied.error as InstanceType<typeof PaymentDeclinedError>).code).toBe("authentication_failed");
  });

  it("cash on delivery needs no gateway", async () => {
    const { value } = await authorize({ method: "cash_on_delivery" });
    expect(value).toEqual({});
  });
});
