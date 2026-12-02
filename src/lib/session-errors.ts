/**
 * Errors that mean "no valid admin session" (not signed in, expired JWT, or RLS / is_admin() refused).
 *  - 42501: insufficient_privilege (anon calling an admin RPC, or is_admin() check failing)
 *  - PGRST301 / PGRST302 / PGRST303: JWT invalid / missing / expired
 */
const AUTH_ERROR_CODES = new Set(["42501", "PGRST301", "PGRST302", "PGRST303"]);

export function isAuthErrorCode(code: string | undefined): boolean {
  return code !== undefined && AUTH_ERROR_CODES.has(code);
}

export class AuthRequiredError extends Error {
  readonly code = "AUTH_REQUIRED";
  constructor(message = "Your session has expired. Sign in again.") {
    super(message);
    this.name = "AuthRequiredError";
  }
}

export function isAuthRequiredError(error: unknown): error is AuthRequiredError {
  return error instanceof AuthRequiredError;
}
