import { describe, expect, it } from "vitest";
import { mapAuthError } from "@/lib/auth/auth-actions";

describe("mapAuthError", () => {
  it("maps sign-in errors by code", () => {
    expect(mapAuthError("signin", { code: "invalid_credentials", status: 400 })).toBe("invalidCredentials");
    expect(mapAuthError("signin", { code: "email_not_confirmed", status: 400 })).toBe("emailNotConfirmed");
  });

  it("reports rate limits instead of wrong password", () => {
    expect(mapAuthError("signin", { code: "over_request_rate_limit", status: 429 })).toBe("rateLimitError");
    expect(mapAuthError("reset", { status: 429 })).toBe("rateLimitError");
  });

  it("maps sign-up errors", () => {
    expect(mapAuthError("signup", { code: "weak_password", status: 422 })).toBe("weakPassword");
    expect(mapAuthError("signup", { code: "user_already_exists", status: 422 })).toBe("emailAlreadyExists");
    expect(mapAuthError("signup", { code: "unexpected_failure", status: 500 })).toBe("signUpError");
  });
});
