import { createHmac, timingSafeEqual } from "crypto";

export const CHECK_COOKIE_NAME = "rk_checks";
export const CHECK_COOKIE_TTL_SECONDS = 60 * 60 * 24;
const MAX_COOKIE_IDS = 12;

interface CookiePayload {
  ids: string[];
  exp: number;
}

function signData(encoded: string, secret: string): string {
  return createHmac("sha256", secret).update(encoded).digest("base64url");
}

/** Signs a bounded list of guest check IDs with an expiration timestamp. */
export function signCheckCookiePayload(
  ids: string[],
  secret: string,
  nowMs = Date.now(),
): string {
  const uniqueIds = Array.from(new Set(ids)).slice(-MAX_COOKIE_IDS);
  const payload: CookiePayload = {
    ids: uniqueIds,
    exp: Math.floor(nowMs / 1000) + CHECK_COOKIE_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = signData(encoded, secret);
  return `${encoded}.${signature}`;
}

/** Verifies an HMAC-signed guest check cookie and returns authorized check IDs. */
export function verifyCheckCookiePayload(
  token: string | undefined,
  secret: string,
  nowMs = Date.now(),
): string[] {
  if (!token || !secret) return [];

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) return [];

  const encoded = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  const expectedSig = signData(encoded, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return [];
  if (!timingSafeEqual(providedBuf, expectedBuf)) return [];

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as unknown;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("ids" in parsed) ||
      !("exp" in parsed)
    ) {
      return [];
    }

    const { ids, exp } = parsed as { ids: unknown; exp: unknown };
    if (typeof exp !== "number" || exp < Math.floor(nowMs / 1000)) {
      return [];
    }
    if (!Array.isArray(ids)) return [];

    return ids.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}
