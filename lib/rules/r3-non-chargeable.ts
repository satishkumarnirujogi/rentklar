import { lookupGermanCategory, type CostCategory } from "@/lib/categories";
import type { Finding } from "@/lib/schemas/finding";
import { roundEur, type RuleInput } from "./types";

const NON_CHARGEABLE_CATEGORIES = new Set<CostCategory>([
  "administration",
  "repairs",
  "reserves",
  "bank_fees",
]);

/** R3: Flags non-chargeable landlord costs under § 1 BetrKV (admin, repairs, reserves, bank fees). */
export function checkR3NonChargeable(input: RuleInput): Finding[] {
  const findings: Finding[] = [];

  input.bill.items.forEach((item, index) => {
    if (item.tenantShareEur <= 0) return;

    const dictMatch = lookupGermanCategory(item.nameDe);
    const effectiveCategory = NON_CHARGEABLE_CATEGORIES.has(item.category)
      ? item.category
      : dictMatch && NON_CHARGEABLE_CATEGORIES.has(dictMatch.category)
        ? dictMatch.category
        : null;

    if (!effectiveCategory) return;

    findings.push({
      ruleId: "R3",
      status: "likely_error",
      amountAtRiskEur: roundEur(item.tenantShareEur),
      itemsAffected: [index],
      summaryKey: "rules.R3.summary",
      explanationKey: "rules.R3.explanation",
      values: {
        itemEn: item.nameEn || item.nameDe,
        itemDe: item.nameDe,
        amount: roundEur(item.tenantShareEur).toFixed(2),
        category: effectiveCategory,
      },
      legalRef: "§ 1 BetrKV",
    });
  });

  return findings;
}
