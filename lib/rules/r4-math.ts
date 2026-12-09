import type { Finding } from "@/lib/schemas/finding";
import { countBillingMonths, roundEur, type RuleInput } from "./types";

const TOLERANCE_EUR = 0.05;

/** R4: Checks arithmetic consistency between item shares, total, advances, and balance. */
export function checkR4Math(input: RuleInput): Finding[] {
  const { bill, monthlyAdvanceEur, moveInOn } = input;
  const itemsSum = roundEur(
    bill.items.reduce((acc, item) => acc + item.tenantShareEur, 0),
  );
  const totalDiff = roundEur(Math.abs(itemsSum - bill.totalCostEur));

  if (totalDiff > TOLERANCE_EUR) {
    return [
      {
        ruleId: "R4",
        status: "likely_error",
        amountAtRiskEur: totalDiff,
        itemsAffected: [],
        summaryKey: "rules.R4.summary",
        explanationKey: "rules.R4.explanation",
        values: {
          diff: totalDiff.toFixed(2),
          what: "itemsTotal",
        },
        legalRef: "Arithmetic",
      },
    ];
  }

  const expectedBalance = roundEur(bill.totalCostEur - bill.advancesPaidEur);
  const balanceDiff = roundEur(Math.abs(expectedBalance - bill.balanceEur));
  if (balanceDiff > TOLERANCE_EUR) {
    return [
      {
        ruleId: "R4",
        status: "likely_error",
        amountAtRiskEur: balanceDiff,
        itemsAffected: [],
        summaryKey: "rules.R4.summary",
        explanationKey: "rules.R4.explanation",
        values: {
          diff: balanceDiff.toFixed(2),
          what: "balance",
        },
        legalRef: "Arithmetic",
      },
    ];
  }

  const movedInDuringPeriod =
    moveInOn !== null && moveInOn > bill.periodStart && moveInOn <= bill.periodEnd;

  if (monthlyAdvanceEur !== null && monthlyAdvanceEur > 0 && !movedInDuringPeriod) {
    const months = countBillingMonths(bill.periodStart, bill.periodEnd);
    const expectedAdvances = roundEur(monthlyAdvanceEur * months);
    const advDiff = roundEur(Math.abs(expectedAdvances - bill.advancesPaidEur));
    if (advDiff > 1) {
      return [
        {
          ruleId: "R4",
          status: "likely_error",
          amountAtRiskEur: advDiff,
          itemsAffected: [],
          summaryKey: "rules.R4.summary",
          explanationKey: "rules.R4.explanation",
          values: {
            diff: advDiff.toFixed(2),
            what: "advances",
          },
          legalRef: "Arithmetic",
        },
      ];
    }
  }

  return [];
}
