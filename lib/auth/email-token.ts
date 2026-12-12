import { createHmac, timingSafeEqual } from "crypto";

export type EmailAction = "outcome" | "unsubscribe" | "keep_case" | "save_check";

interface EmailTokenPayload {
  caseId: string;
  action: EmailAction;
  exp: number;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 60; // 60 days

function signEncoded(encoded: string, secret: string): string {
  return createHmac("sha256", secret).update(encoded).digest("base64url");
}

/** Signs a case action token for unauthenticated one-click email links. */
export function signEmailToken(
  params: { caseId: string; action: EmailAction; ttlSeconds?: number },
  secret: string,
  nowMs = Date.now(),
): string {
  const payload: EmailTokenPayload = {
    caseId: params.caseId,
    action: params.action,
    exp: Math.floor(nowMs / 1000) + (params.ttlSeconds ?? DEFAULT_TTL_SECONDS),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signEncoded(encoded, secret);
  return `${encoded}.${sig}`;
}

/** Verifies an email token against the expected action and returns its caseId or null. */
export function verifyEmailToken(
  token: string | null | undefined,
  expectedAction: EmailAction,
  secret: string,
  nowMs = Date.now(),
): string | null {
  if (!token || !secret) return null;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0 || dotIdx === token.length - 1) return null;

  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = signEncoded(encoded, secret);

  const sigBuf = Buffer.from(sig, "utf8");
  const expBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<EmailTokenPayload>;
    if (
      typeof parsed.caseId !== "string" ||
      parsed.action !== expectedAction ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(nowMs / 1000)) {
      return null;
    }
    return parsed.caseId;
  } catch {
    return null;
  }
}
