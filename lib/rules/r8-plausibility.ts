import type { Finding } from "@/lib/schemas/finding";
import { CATEGORY_BENCHMARKS } from "./benchmarks";
import { countBillingMonths, type RuleInput } from "./types";

/** R8: Flags operating costs clearly above typical German Betriebskostenspiegel values. */
export function checkR8Plausibility(input: RuleInput): Finding[] {
  const months = countBillingMonths(input.bill.periodStart, input.bill.periodEnd);
  if (!input.flatSizeM2 || input.flatSizeM2 <= 0 || months <= 0) return [];

  const flatSizeM2 = input.flatSizeM2;
  const findings: Finding[] = [];

  input.bill.items.forEach((item, index) => {
    const benchmark = CATEGORY_BENCHMARKS[item.category];
    if (!benchmark || item.tenantShareEur <= 0) return;

    const perM2Month = item.tenantShareEur / (flatSizeM2 * months);
    if (perM2Month <= benchmark.flagAboveEurPerM2Month) return;

    findings.push({
      ruleId: "R8",
      status: "check",
      amountAtRiskEur: 0,
      itemsAffected: [index],
      summaryKey: "rules.R8.summary",
      explanationKey: "rules.R8.explanation",
      values: {
        itemEn: item.nameEn || item.nameDe,
        perM2: perM2Month.toFixed(2),
        typicalRange: `${benchmark.lowEurPerM2Month.toFixed(2)} to ${benchmark.highEurPerM2Month.toFixed(2)} €/m²`,
      },
      legalRef: "Benchmark data",
    });
  });

  return findings;
}
