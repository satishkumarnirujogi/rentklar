import type { Finding } from "@/lib/schemas/finding";
import type { RuleInput } from "./types";

/** R5: Checks whether heating consumption share is within the 50% to 70% statutory range (§ 7 HeizkostenV). */
export function checkR5HeatingSplit(input: RuleInput): Finding[] {
  const pct = input.bill.heating.consumptionSharePct;
  if (pct === null) return [];
  if (pct >= 50 && pct <= 70) return [];

  return [
    {
      ruleId: "R5",
      status: "check",
      amountAtRiskEur: 0,
      itemsAffected: [],
      summaryKey: "rules.R5.summary",
      explanationKey: "rules.R5.explanation",
      values: { pct },
      legalRef: "§ 7 HeizkostenV",
    },
  ];
}
