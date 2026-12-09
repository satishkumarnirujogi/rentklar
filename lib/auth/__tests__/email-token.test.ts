import { describe, expect, it } from "vitest";
import { signEmailToken, verifyEmailToken } from "@/lib/auth/email-token";

describe("email action tokens", () => {
  const secret = "test-app-secret-for-email-links-1234";
  const now = 1_700_000_000_000;

  it("verifies valid outcome, unsubscribe, and keep_case tokens", () => {
    const token = signEmailToken(
      { caseId: "case-123", action: "outcome" },
      secret,
      now,
    );
    expect(verifyEmailToken(token, "outcome", secret, now + 5000)).toBe(
      "case-123",
    );
  });

  it("rejects wrong action or tampered signature", () => {
    const token = signEmailToken(
      { caseId: "case-123", action: "unsubscribe" },
      secret,
      now,
    );
    expect(verifyEmailToken(token, "outcome", secret, now)).toBeNull();
    expect(verifyEmailToken(`${token}a`, "unsubscribe", secret, now)).toBeNull();
  });

  it("rejects expired tokens", () => {
    const token = signEmailToken(
      { caseId: "case-123", action: "keep_case", ttlSeconds: 60 },
      secret,
      now,
    );
    expect(verifyEmailToken(token, "keep_case", secret, now + 61_000)).toBeNull();
  });
});
