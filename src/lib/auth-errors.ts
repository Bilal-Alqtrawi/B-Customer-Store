/**
 * Maps Supabase auth errors to a small set of kinds.
 * Each kind has a translated message in `authErrors.*` (store locales).
 */
export type AuthErrorKind =
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "alreadyRegistered"
  | "weakPassword"
  | "invalidEmail"
  | "rateLimited"
  | "providerDisabled"
  | "signupDisabled"
  | "network"
  | "unknown";

interface ErrorLike {
  code?: string;
  message?: string;
  status?: number;
}

export function getAuthErrorKind(err: unknown): AuthErrorKind {
  const e = (err ?? {}) as ErrorLike;
  const code = e.code ?? "";
  const msg = (e.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || msg.includes("invalid login credentials")) return "invalidCredentials";
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) return "emailNotConfirmed";
  if (code === "user_already_exists" || code === "email_exists" || msg.includes("already registered")) return "alreadyRegistered";
  if (code === "weak_password" || msg.includes("password should")) return "weakPassword";
  if (code === "email_address_invalid" || (msg.includes("email address") && msg.includes("invalid"))) return "invalidEmail";
  if (code.startsWith("over_") || e.status === 429 || msg.includes("rate limit")) return "rateLimited";
  if (code === "provider_disabled" || msg.includes("provider is not enabled")) return "providerDisabled";
  if (code === "signup_disabled" || msg.includes("signups not allowed")) return "signupDisabled";
  if (msg.includes("failed to fetch") || msg.includes("network")) return "network";
  return "unknown";
}
