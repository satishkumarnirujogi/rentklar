import "server-only";

export const DAILY_CHECK_LIMIT = 5;
const WINDOW_SECONDS = 60 * 60 * 24;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

function checkMemoryRateLimit(ip: string, nowMs: number): RateLimitResult {
  const existing = memoryBuckets.get(ip);
  if (!existing || existing.resetAt <= nowMs) {
    const resetAt = nowMs + WINDOW_SECONDS * 1000;
    memoryBuckets.set(ip, { count: 1, resetAt });
    return { allowed: true, remaining: DAILY_CHECK_LIMIT - 1, resetAt };
  }

  existing.count += 1;
  const allowed = existing.count <= DAILY_CHECK_LIMIT;
  return {
    allowed,
    remaining: Math.max(0, DAILY_CHECK_LIMIT - existing.count),
    resetAt: existing.resetAt,
  };
}

/** Enforces 5 bill checks per IP per 24 hours using Upstash Redis or an in-memory fallback. */
export async function checkUploadRateLimit(ip: string): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const normalizedIp = ip.trim() || "unknown";
  const nowMs = Date.now();

  if (!redisUrl || !redisToken) {
    return checkMemoryRateLimit(normalizedIp, nowMs);
  }

  const dayKey = new Date(nowMs).toISOString().slice(0, 10);
  const key = `rk:upload:${normalizedIp}:${dayKey}`;

  try {
    const response = await fetch(`${redisUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, WINDOW_SECONDS, "NX"],
      ]),
      cache: "no-store",
    });

    if (!response.ok) {
      return checkMemoryRateLimit(normalizedIp, nowMs);
    }

    const data = (await response.json()) as Array<{ result?: number }>;
    const count = typeof data[0]?.result === "number" ? data[0].result : 1;

    return {
      allowed: count <= DAILY_CHECK_LIMIT,
      remaining: Math.max(0, DAILY_CHECK_LIMIT - count),
      resetAt: nowMs + WINDOW_SECONDS * 1000,
    };
  } catch {
    return checkMemoryRateLimit(normalizedIp, nowMs);
  }
}
