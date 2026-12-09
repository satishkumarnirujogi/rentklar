import type { Finding } from "@/lib/schemas/finding";
import { addMonthsIso, subtractOneDayIso, type RuleInput } from "./types";

/** R2: Checks that the billing period does not exceed 12 months (§ 556 (3) BGB). */
export function checkR2Period(input: RuleInput): Finding[] {
  const maxPeriodEnd = subtractOneDayIso(addMonthsIso(input.bill.periodStart, 12));
  if (input.bill.periodEnd <= maxPeriodEnd) {
    return [];
  }

  return [
    {
      ruleId: "R2",
      status: "likely_error",
      amountAtRiskEur: 0,
      itemsAffected: [],
      summaryKey: "rules.R2.summary",
      explanationKey: "rules.R2.explanation",
      values: {
        periodStart: input.bill.periodStart,
        periodEnd: input.bill.periodEnd,
      },
      legalRef: "§ 556 (3) BGB",
    },
  ];
}
