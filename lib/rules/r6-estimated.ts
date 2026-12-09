import type { CostCategory } from "@/lib/categories";
import type { Finding } from "@/lib/schemas/finding";
import { roundEur, type RuleInput } from "./types";

const METERED_CATEGORIES = new Set<CostCategory>([
  "heating",
  "hot_water",
  "cold_water_sewage",
]);

/** R6: Flags estimated heating or water readings eligible for a 15% reduction (§ 12 HeizkostenV). */
export function checkR6Estimated(input: RuleInput): Finding[] {
  const findings: Finding[] = [];

  input.bill.items.forEach((item, index) => {
    if (!item.estimated || item.tenantShareEur <= 0) return;
    if (!METERED_CATEGORIES.has(item.category)) return;

    findings.push({
      ruleId: "R6",
      status: "check",
      amountAtRiskEur: roundEur(item.tenantShareEur * 0.15),
      itemsAffected: [index],
      summaryKey: "rules.R6.summary",
      explanationKey: "rules.R6.explanation",
      values: {
        itemEn: item.nameEn || item.nameDe,
        itemDe: item.nameDe,
      },
      legalRef: "§ 12 HeizkostenV",
    });
  });

  return findings;
}
