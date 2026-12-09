import { describe, expect, it } from "vitest";
import {
  signCheckCookiePayload,
  verifyCheckCookiePayload,
} from "@/lib/auth/check-cookie-core";

describe("guest check cookie signing", () => {
  const secret = "test-secret-with-enough-length-123456";

  it("verifies valid signed check IDs", () => {
    const now = 1_700_000_000_000;
    const token = signCheckCookiePayload(["id-1", "id-2", "id-1"], secret, now);
    expect(verifyCheckCookiePayload(token, secret, now + 1000)).toEqual([
      "id-1",
      "id-2",
    ]);
  });

  it("rejects tampered tokens or wrong secrets", () => {
    const now = 1_700_000_000_000;
    const token = signCheckCookiePayload(["id-1"], secret, now);
    expect(verifyCheckCookiePayload(`${token}x`, secret, now)).toEqual([]);
    expect(verifyCheckCookiePayload(token, "wrong-secret-1234567890", now)).toEqual(
      [],
    );
  });

  it("rejects expired tokens", () => {
    const now = 1_700_000_000_000;
    const token = signCheckCookiePayload(["id-1"], secret, now);
    const after25Hours = now + 25 * 60 * 60 * 1000;
    expect(verifyCheckCookiePayload(token, secret, after25Hours)).toEqual([]);
  });
});
