/**
 * Mock payment gateway (test mode). Pure logic, no network: the outcome depends only on
 * the test card number, like Stripe test mode. Real card numbers are refused.
 * Server side, `confirm_mock_payment` (migration 005) marks the payment paid.
 */

export type MockOutcome =
  | "success"
  | "requires_3ds"
  | "card_declined"
  | "insufficient_funds"
  | "expired_card"
  | "incorrect_cvc"
  | "processing_error";

export interface TestCard {
  number: string;
  brand: "visa" | "mastercard" | "amex";
  outcome: MockOutcome;
}

/** Shown in the checkout test panel and the admin settings page. */
export const TEST_CARDS: TestCard[] = [
  { number: "4242 4242 4242 4242", brand: "visa", outcome: "success" },
  { number: "5555 5555 5555 4444", brand: "mastercard", outcome: "success" },
  { number: "4000 0025 0000 3155", brand: "visa", outcome: "requires_3ds" },
  { number: "4000 0000 0000 0002", brand: "visa", outcome: "card_declined" },
  { number: "4000 0000 0000 9995", brand: "visa", outcome: "insufficient_funds" },
  { number: "4000 0000 0000 0069", brand: "visa", outcome: "expired_card" },
  { number: "4000 0000 0000 0127", brand: "visa", outcome: "incorrect_cvc" },
  { number: "4000 0000 0000 0119", brand: "visa", outcome: "processing_error" },
];

export const digitsOnly = (value: string) => value.replace(/\D/g, "");

/** Luhn checksum (all test cards pass it). */
export function luhnValid(cardNumber: string): boolean {
  const d = digitsOnly(cardNumber);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
  }
  return sum % 10 === 0;
}

export function cardBrand(cardNumber: string): TestCard["brand"] | "unknown" {
  const d = digitsOnly(cardNumber);
  if (/^4/.test(d)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(d)) return "mastercard";
  if (/^3[47]/.test(d)) return "amex";
  return "unknown";
}

/** "4242424242424242" -> "4242 4242 4242 4242" (for the input while typing). */
export function formatCardNumber(value: string): string {
  return digitsOnly(value).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** "1230" -> "12/30" */
export function formatExpiry(value: string): string {
  const d = digitsOnly(value).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

export function isExpired(expiry: string, now = new Date()): boolean {
  const m = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!m) return true;
  const month = Number(m[1]);
  if (month < 1 || month > 12) return true;
  const year = 2000 + Number(m[2]);
  // Valid through the last day of the expiry month.
  return new Date(year, month, 1) <= now;
}

export type CardCheck =
  | { ok: true; outcome: MockOutcome }
  | { ok: false; error: "invalid_number" | "invalid_expiry" | "invalid_cvc" | "missing_name" | "not_test_card" | "expired_card" };

/** Validates the form and resolves the test-mode outcome for a card. */
export function checkTestCard(
  card: { cardNumber: string; expiryDate: string; cvv: string; cardholderName: string },
  now = new Date(),
): CardCheck {
  if (!luhnValid(card.cardNumber)) return { ok: false, error: "invalid_number" };
  if (!/^\d{2}\/\d{2}$/.test(card.expiryDate)) return { ok: false, error: "invalid_expiry" };
  if (!/^\d{3,4}$/.test(card.cvv)) return { ok: false, error: "invalid_cvc" };
  if (!card.cardholderName.trim()) return { ok: false, error: "missing_name" };

  const match = TEST_CARDS.find((c) => digitsOnly(c.number) === digitsOnly(card.cardNumber));
  if (!match) return { ok: false, error: "not_test_card" };
  if (isExpired(card.expiryDate, now)) return { ok: false, error: "expired_card" };
  return { ok: true, outcome: match.outcome };
}

export function maskCard(cardNumber: string): string {
  // Same format the checkout action and place_guest_order accept (anything else is rejected).
  return `****-****-****-${digitsOnly(cardNumber).slice(-4)}`;
}

/** Short reference like a gateway id: "pi_3k9x2m7q". */
export function mockReference(): string {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  return `pi_${Array.from(bytes, (b) => (b % 36).toString(36)).join("")}${Date.now().toString(36).slice(-4)}`;
}
