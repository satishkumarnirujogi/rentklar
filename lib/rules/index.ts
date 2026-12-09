import type { Finding } from "@/lib/schemas/finding";
import { checkR1Delivery } from "./r1-delivery";
import { checkR2Period } from "./r2-period";
import { checkR3NonChargeable } from "./r3-non-chargeable";
import { checkR4Math } from "./r4-math";
import { checkR5HeatingSplit } from "./r5-heating-split";
import { checkR6Estimated } from "./r6-estimated";
import { checkR7Co2 } from "./r7-co2";
import { checkR8Plausibility } from "./r8-plausibility";
import {
  addMonthsIso,
  roundEur,
  type RuleInput,
  type RulesEngineResult,
} from "./types";

function computeSavingsUpTo(findings: Finding[], totalCostEur: number): number {
  const itemMax = new Map<number, number>();
  let billLevelRisk = 0;

  for (const finding of findings) {
    const countsTowardSavings =
      finding.status === "likely_error" ||
      finding.ruleId === "R6" ||
      finding.ruleId === "R7";

    if (!countsTowardSavings || finding.amountAtRiskEur <= 0) continue;

    if (finding.itemsAffected.length === 1) {
      const idx = finding.itemsAffected[0]!;
      const prev = itemMax.get(idx) ?? 0;
      if (finding.amountAtRiskEur > prev) {
        itemMax.set(idx, finding.amountAtRiskEur);
      }
    } else {
      billLevelRisk += finding.amountAtRiskEur;
    }
  }

  let itemLevelRisk = 0;
  for (const val of itemMax.values()) {
    itemLevelRisk += val;
  }

  const rawTotal = roundEur(billLevelRisk + itemLevelRisk);
  return Math.max(0, Math.min(roundEur(totalCostEur), rawTotal));
}

/** Runs deterministic rules R1 to R8 against confirmed bill data and computes deduplicated savings. */
export function runAllRules(input: RuleInput): RulesEngineResult {
  const findings: Finding[] = [
    ...checkR1Delivery(input),
    ...checkR2Period(input),
    ...checkR3NonChargeable(input),
    ...checkR4Math(input),
    ...checkR5HeatingSplit(input),
    ...checkR6Estimated(input),
    ...checkR7Co2(input),
    ...checkR8Plausibility(input),
  ];

  const savingsUpToEur = computeSavingsUpTo(findings, input.bill.totalCostEur);
  const objectionDeadline = addMonthsIso(input.receivedOn, 12);

  return {
    findings,
    savingsUpToEur,
    objectionDeadline,
  };
}
