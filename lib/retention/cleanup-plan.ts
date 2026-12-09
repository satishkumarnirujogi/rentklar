export interface RetentionDocumentRow {
  id: string;
  checkId: string;
  storagePath: string;
  deleteAfter: string | null;
}

export interface RetentionCheckRow {
  id: string;
  userId: string | null;
  createdAt: string;
  savedAt: string | null;
  lastActivityAt: string;
  closedAt: string | null;
  dataDeleteAfter: string | null;
}

const DAY_MS = 86_400_000;
const GUEST_TTL_MS = DAY_MS; // 24 hours
const CLOSED_TTL_MS = 90 * DAY_MS; // 3 months
const INACTIVE_TTL_MS = 365 * DAY_MS; // 12 months
const WARNING_THRESHOLD_MS = (365 - 14) * DAY_MS; // 14 days before 12-month inactivity deletion

/** Returns true if a document's delete_after timestamp has passed. */
export function isDocumentExpired(
  doc: RetentionDocumentRow,
  nowMs = Date.now(),
): boolean {
  if (!doc.deleteAfter) return false;
  return Date.parse(doc.deleteAfter) <= nowMs;
}

/** Returns true if a check should be deleted under guest (24h), closed (3mo), or inactive (12mo) rules. */
export function isCheckExpired(
  check: RetentionCheckRow,
  nowMs = Date.now(),
): boolean {
  if (check.dataDeleteAfter && Date.parse(check.dataDeleteAfter) <= nowMs) {
    return true;
  }

  if (check.userId === null && check.savedAt === null) {
    return Date.parse(check.createdAt) + GUEST_TTL_MS <= nowMs;
  }

  if (check.closedAt && Date.parse(check.closedAt) + CLOSED_TTL_MS <= nowMs) {
    return true;
  }

  return Date.parse(check.lastActivityAt) + INACTIVE_TTL_MS <= nowMs;
}

/** Returns true if an open saved case is within 14 days of its 12-month inactivity deletion. */
export function needsInactivityWarning(
  check: RetentionCheckRow,
  nowMs = Date.now(),
): boolean {
  if (!check.userId || check.closedAt) return false;
  const elapsed = nowMs - Date.parse(check.lastActivityAt);
  return elapsed >= WARNING_THRESHOLD_MS && elapsed < INACTIVE_TTL_MS;
}

/** Classifies expired documents, expired checks, and checks needing a 14-day inactivity warning. */
export function buildCleanupPlan(
  docs: RetentionDocumentRow[],
  checks: RetentionCheckRow[],
  nowMs = Date.now(),
) {
  const expiredCheckIds = new Set(
    checks.filter((c) => isCheckExpired(c, nowMs)).map((c) => c.id),
  );

  const expiredDocs = docs.filter(
    (d) => isDocumentExpired(d, nowMs) || expiredCheckIds.has(d.checkId),
  );

  const warningChecks = checks.filter(
    (c) => !expiredCheckIds.has(c.id) && needsInactivityWarning(c, nowMs),
  );

  return {
    expiredDocIds: expiredDocs.map((d) => d.id),
    expiredStoragePaths: expiredDocs.map((d) => d.storagePath),
    expiredCheckIds: Array.from(expiredCheckIds),
    warningCheckIds: warningChecks.map((c) => c.id),
  };
}
