import type { Finding } from "@/lib/schemas/finding";
import { addMonthsIso, roundEur, type RuleInput } from "./types";

/** R1: Checks whether the landlord delivered the bill within 12 months of periodEnd (§ 556 (3) BGB). */
export function checkR1Delivery(input: RuleInput): Finding[] {
  const deadline = addMonthsIso(input.bill.periodEnd, 12);
  if (input.receivedOn <= deadline || input.bill.balanceEur <= 0) {
    return [];
  }

  return [
    {
      ruleId: "R1",
      status: "likely_error",
      amountAtRiskEur: roundEur(input.bill.balanceEur),
      itemsAffected: [],
      summaryKey: "rules.R1.summary",
      explanationKey: "rules.R1.explanation",
      values: {
        periodEnd: input.bill.periodEnd,
        deadline,
        receivedOn: input.receivedOn,
      },
      legalRef: "§ 556 (3) BGB",
    },
  ];
}
