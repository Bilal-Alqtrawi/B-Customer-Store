/**
 * Payments: mock gateway (test mode) + reads.
 *
 * Flow (card / PayPal):
 *   1. `authorizePayment` validates and resolves the test outcome BEFORE the order exists,
 *      so a decline keeps the cart. It returns display-only details (masked card).
 *   2. `placeOrder` (Server Action -> place_guest_order) creates the order with a pending payment,
 *      then captures it in test mode (guest_confirm_mock_payment), all on the server.
 * Cash on delivery skips the gateway and the capture; it is paid when the admin marks the order delivered.
 */
import { supabase } from "@/storefront/lib/supabase";
import { AppError } from "@/storefront/lib/errors";
import { checkTestCard, maskCard, type MockOutcome } from "@/storefront/lib/mock-gateway";
import type { PaymentMethod } from "@/storefront/types/commerce";

const SIMULATION_DELAY_MS = 1200;

export interface CardPaymentData {
  cardNumber: string;
  expiryDate: string;
  cvv: string;
  cardholderName: string;
}

export interface AuthorizePaymentInput {
  method: PaymentMethod;
  cardData?: CardPaymentData;
  /** Answer to the 3-D Secure challenge, when the card asks for one. */
  confirm3ds?: () => Promise<boolean>;
}

/** Thrown on a decline. `code` is a translation key suffix (`checkout.mock.errors.<code>`). */
export class PaymentDeclinedError extends AppError {
  constructor(code: string) {
    super(code, code);
    this.name = "PaymentDeclinedError";
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Mock gateway authorization. Writes nothing. Never returns the card number or CVV. */
export async function authorizePayment(
  input: AuthorizePaymentInput,
): Promise<Record<string, string>> {
  const { method, cardData } = input;

  if (method === "cash_on_delivery" || method === "bank_transfer") return {};
  if (method === "paypal") {
    await wait(SIMULATION_DELAY_MS);
    return { gateway: "mock", mode: "test", wallet: "paypal_sandbox" };
  }

  if (!cardData) throw new AppError("Card details are required");
  const check = checkTestCard(cardData);
  if (!check.ok) throw new PaymentDeclinedError(check.error);

  await wait(SIMULATION_DELAY_MS);

  let outcome: MockOutcome = check.outcome;
  if (outcome === "requires_3ds") {
    const approved = input.confirm3ds ? await input.confirm3ds() : false;
    outcome = approved ? "success" : "card_declined";
    if (!approved) throw new PaymentDeclinedError("authentication_failed");
  }
  if (outcome !== "success") throw new PaymentDeclinedError(outcome);

  return {
    gateway: "mock",
    mode: "test",
    cardholderName: cardData.cardholderName.trim(),
    maskedCard: maskCard(cardData.cardNumber),
    expiryDate: cardData.expiryDate,
  };
}

/** Store-wide switches (migration 005). Defaults to test mode off if the table is missing. */
export async function getPaymentSettings(): Promise<{ mockPaymentsEnabled: boolean }> {
  const { data, error } = await supabase
    .from("app_settings")
    .select("mock_payments_enabled")
    .maybeSingle();
  if (error || !data) return { mockPaymentsEnabled: false };
  return { mockPaymentsEnabled: Boolean(data.mock_payments_enabled) };
}
