import type { Finding } from "@/lib/schemas/finding";
import { roundEur, type RuleInput } from "./types";

/** R7: Checks for mandatory CO2 cost split disclosure on gas or oil heating from 2023+ (§ 7 (4) CO2KostAufG). */
export function checkR7Co2(input: RuleInput): Finding[] {
  const { bill } = input;
  if (bill.heatingType !== "gas" && bill.heatingType !== "oil") return [];
  if (bill.periodEnd < "2023-01-01") return [];
  if (bill.heating.co2InfoPresent) return [];

  const heatingItemIndices = bill.items
    .map((item, idx) =>
      item.category === "heating" || item.category === "hot_water" ? idx : -1,
    )
    .filter((idx) => idx >= 0);

  const itemsHeatingSum = heatingItemIndices.reduce(
    (sum, idx) => sum + (bill.items[idx]?.tenantShareEur ?? 0),
    0,
  );

  const heatingBase =
    bill.heating.totalEur !== null && bill.heating.totalEur > 0
      ? bill.heating.totalEur
      : itemsHeatingSum;

  if (heatingBase <= 0) return [];

  return [
    {
      ruleId: "R7",
      status: "check",
      amountAtRiskEur: roundEur(heatingBase * 0.03),
      itemsAffected: heatingItemIndices,
      summaryKey: "rules.R7.summary",
      explanationKey: "rules.R7.explanation",
      values: {},
      legalRef: "§ 7 (4) CO2KostAufG",
    },
  ];
}
