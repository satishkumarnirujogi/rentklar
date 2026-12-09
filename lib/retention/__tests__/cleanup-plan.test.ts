import { describe, expect, it } from "vitest";
import {
  buildCleanupPlan,
  isCheckExpired,
  isDocumentExpired,
  needsInactivityWarning,
  type RetentionCheckRow,
  type RetentionDocumentRow,
} from "@/lib/retention/cleanup-plan";

const BASE = Date.parse("2026-01-01T00:00:00Z");
const DAY = 86_400_000;

function makeCheck(overrides: Partial<RetentionCheckRow>): RetentionCheckRow {
  return {
    id: "chk-1",
    userId: null,
    createdAt: new Date(BASE).toISOString(),
    savedAt: null,
    lastActivityAt: new Date(BASE).toISOString(),
    closedAt: null,
    dataDeleteAfter: null,
    ...overrides,
  };
}

describe("data retention cleanup plan", () => {
  it("expires guest checks after 24 hours", () => {
    const guest = makeCheck({});
    expect(isCheckExpired(guest, BASE + 23 * 3600_000)).toBe(false);
    expect(isCheckExpired(guest, BASE + 25 * 3600_000)).toBe(true);
  });

  it("expires saved-case documents at 30 days unless keep_documents makes deleteAfter null", () => {
    const expDoc: RetentionDocumentRow = {
      id: "doc-1",
      checkId: "chk-saved",
      storagePath: "chk-saved/bill.pdf",
      deleteAfter: new Date(BASE + 30 * DAY).toISOString(),
    };
    const keptDoc: RetentionDocumentRow = {
      id: "doc-2",
      checkId: "chk-saved",
      storagePath: "chk-saved/letter.pdf",
      deleteAfter: null,
    };

    expect(isDocumentExpired(expDoc, BASE + 29 * DAY)).toBe(false);
    expect(isDocumentExpired(expDoc, BASE + 30 * DAY)).toBe(true);
    expect(isDocumentExpired(keptDoc, BASE + 120 * DAY)).toBe(false);
  });

  it("expires closed cases after 3 months and warns 14 days before 12-month inactivity", () => {
    const closed = makeCheck({
      id: "chk-closed",
      userId: "usr-1",
      savedAt: new Date(BASE).toISOString(),
      closedAt: new Date(BASE).toISOString(),
    });
    expect(isCheckExpired(closed, BASE + 89 * DAY)).toBe(false);
    expect(isCheckExpired(closed, BASE + 90 * DAY)).toBe(true);

    const inactive = makeCheck({
      id: "chk-inactive",
      userId: "usr-1",
      savedAt: new Date(BASE).toISOString(),
      lastActivityAt: new Date(BASE).toISOString(),
    });
    expect(needsInactivityWarning(inactive, BASE + 340 * DAY)).toBe(false);
    expect(needsInactivityWarning(inactive, BASE + 351 * DAY)).toBe(true);
    expect(isCheckExpired(inactive, BASE + 365 * DAY)).toBe(true);

    const plan = buildCleanupPlan([], [inactive], BASE + 352 * DAY);
    expect(plan.warningCheckIds).toEqual(["chk-inactive"]);
    expect(plan.expiredCheckIds).toEqual([]);
  });
});
