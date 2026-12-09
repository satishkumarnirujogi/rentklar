import { describe, expect, it } from "vitest";
import { checkR8Plausibility } from "@/lib/rules/r8-plausibility";
import type { RuleBillItem, RuleInput } from "@/lib/rules/types";

function makeInput(items: RuleBillItem[]): RuleInput {
  return {
    flatSizeM2: 60,
    monthlyAdvanceEur: 150,
    receivedOn: "2025-05-01",
    moveInOn: null,
    bill: {
      periodStart: "2024-01-01",
      periodEnd: "2024-12-31",
      billDate: "2025-04-20",
      totalCostEur: 2000,
      advancesPaidEur: 1800,
      balanceEur: 200,
      heatingType: "gas",
      heating: { totalEur: 900, consumptionSharePct: 70, areaSharePct: 30, co2InfoPresent: true },
      items,
      fieldConfidence: {},
    },
  };
}

const baseItem: Omit<RuleBillItem, "nameDe" | "nameEn" | "category" | "tenantShareEur"> = {
  buildingTotalEur: null,
  distributionKey: "area",
  keyDetail: null,
  estimated: false,
  confidence: 1,
  sourcePage: 1,
};

describe("R8: Plausibility vs Betriebskostenspiegel", () => {
  it("passes when cost per m² per month is within typical range", () => {
    // 60 m² * 12 mo * 0.20 = 144 € (within 0.10..0.28 for waste)
    const input = makeInput([
      { ...baseItem, nameDe: "Müllabfuhr", nameEn: "Waste collection", category: "waste", tenantShareEur: 144 },
    ]);
    expect(checkR8Plausibility(input)).toEqual([]);
  });

  it("flags check with 0 € claimed when clearly above typical range", () => {
    // 60 m² * 12 mo = 720; 540 / 720 = 0.75 €/m²/mo > 0.45 threshold for waste
    const input = makeInput([
      { ...baseItem, nameDe: "Müllabfuhr", nameEn: "Waste collection", category: "waste", tenantShareEur: 540 },
    ]);
    const findings = checkR8Plausibility(input);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.ruleId).toBe("R8");
    expect(findings[0]?.status).toBe("check");
    expect(findings[0]?.amountAtRiskEur).toBe(0);
    expect(findings[0]?.itemsAffected).toEqual([0]);
  });

  it("skips categories without benchmark data or when flatSizeM2 is omitted (null)", () => {
    const input = makeInput([
      { ...baseItem, nameDe: "Sonstiges", nameEn: "Other", category: "other", tenantShareEur: 900 },
    ]);
    expect(checkR8Plausibility(input)).toEqual([]);

    const noArea = makeInput([
      { ...baseItem, nameDe: "Müllabfuhr", nameEn: "Waste collection", category: "waste", tenantShareEur: 540 },
    ]);
    noArea.flatSizeM2 = null;
    expect(checkR8Plausibility(noArea)).toEqual([]);
  });
});
