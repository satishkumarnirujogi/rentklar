import type { CostCategory } from "@/lib/categories";
import type { Bill, BillItem } from "@/lib/schemas/bill";
import type { Finding } from "@/lib/schemas/finding";

export interface RuleBillItem extends BillItem {
  nameEn: string;
  category: CostCategory;
}

export interface RuleInput {
  bill: Omit<Bill, "items"> & { items: RuleBillItem[] };
  flatSizeM2: number | null;
  monthlyAdvanceEur: number | null;
  receivedOn: string;
  moveInOn: string | null;
}

export type RuleFn = (input: RuleInput) => Finding[];

export interface RulesEngineResult {
  findings: Finding[];
  savingsUpToEur: number;
  objectionDeadline: string;
}

/** Rounds a currency figure to 2 decimal places. */
export function roundEur(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseIsoUtc(iso: string): Date {
  const [y, m, d] = iso.split("-").map((part) => Number.parseInt(part, 10));
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
}

function formatIsoUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Adds calendar months to a YYYY-MM-DD date, clamping to month end (e.g. Feb 29 -> Feb 28). */
export function addMonthsIso(iso: string, months: number): string {
  const [yRaw, mRaw, dRaw] = iso.split("-").map((p) => Number.parseInt(p, 10));
  const y = yRaw ?? 1970;
  const m = (mRaw ?? 1) - 1;
  const d = dRaw ?? 1;

  const targetMonthStart = new Date(Date.UTC(y, m + months, 1));
  const targetYear = targetMonthStart.getUTCFullYear();
  const targetMonth = targetMonthStart.getUTCMonth();
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();

  return formatIsoUtc(new Date(Date.UTC(targetYear, targetMonth, Math.min(d, lastDay))));
}

/** Returns the YYYY-MM-DD date one day before the given ISO date. */
export function subtractOneDayIso(iso: string): string {
  const date = parseIsoUtc(iso);
  date.setUTCDate(date.getUTCDate() - 1);
  return formatIsoUtc(date);
}

/** Counts inclusive billing duration in months (exact integer for full calendar months). */
export function countBillingMonths(periodStart: string, periodEnd: string): number {
  const start = parseIsoUtc(periodStart);
  const end = parseIsoUtc(periodEnd);
  if (end < start) return 0;

  const sy = start.getUTCFullYear();
  const sm = start.getUTCMonth();
  const sd = start.getUTCDate();

  const ey = end.getUTCFullYear();
  const em = end.getUTCMonth();
  const ed = end.getUTCDate();

  const endMonthLastDay = new Date(Date.UTC(ey, em + 1, 0)).getUTCDate();
  if (sd === 1 && ed === endMonthLastDay) {
    return (ey - sy) * 12 + (em - sm) + 1;
  }

  const nextDay = new Date(end.getTime() + 86_400_000);
  if (nextDay.getUTCDate() === sd) {
    return (
      (nextDay.getUTCFullYear() - sy) * 12 + (nextDay.getUTCMonth() - sm)
    );
  }

  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  return Math.max(0.1, Math.round((days / 30.4375) * 100) / 100);
}
