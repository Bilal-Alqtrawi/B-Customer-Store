import { describe, expect, it } from "vitest";
import { getAuthErrorKind } from "@/lib/auth-errors";

describe("getAuthErrorKind", () => {
  it("uses Supabase error codes", () => {
    expect(getAuthErrorKind({ code: "invalid_credentials" })).toBe("invalidCredentials");
    expect(getAuthErrorKind({ code: "email_not_confirmed" })).toBe("emailNotConfirmed");
    expect(getAuthErrorKind({ code: "user_already_exists" })).toBe("alreadyRegistered");
    expect(getAuthErrorKind({ code: "weak_password" })).toBe("weakPassword");
    expect(getAuthErrorKind({ code: "over_email_send_rate_limit" })).toBe("rateLimited");
  });

  it("falls back to the message when there is no code", () => {
    expect(getAuthErrorKind({ message: "Invalid login credentials" })).toBe("invalidCredentials");
    expect(getAuthErrorKind(new TypeError("Failed to fetch"))).toBe("network");
    expect(getAuthErrorKind({ status: 429 })).toBe("rateLimited");
  });

  it("returns unknown for anything else", () => {
    expect(getAuthErrorKind(null)).toBe("unknown");
    expect(getAuthErrorKind({ message: "boom" })).toBe("unknown");
  });
});
