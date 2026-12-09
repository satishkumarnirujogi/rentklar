import { describe, expect, it } from "vitest";
import { checkR6Estimated } from "@/lib/rules/r6-estimated";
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
      totalCostEur: 1800,
      advancesPaidEur: 1800,
      balanceEur: 0,
      heatingType: "gas",
      heating: { totalEur: 800, consumptionSharePct: 70, areaSharePct: 30, co2InfoPresent: true },
      items,
      fieldConfidence: {},
    },
  };
}

const baseItem: Omit<RuleBillItem, "nameDe" | "nameEn" | "category" | "tenantShareEur" | "estimated"> = {
  buildingTotalEur: null,
  distributionKey: "consumption",
  keyDetail: null,
  confidence: 1,
  sourcePage: 1,
};

describe("R6: Estimated readings (§ 12 HeizkostenV)", () => {
  it("passes when no items are estimated", () => {
    const input = makeInput([
      { ...baseItem, nameDe: "Heizkosten", nameEn: "Heating", category: "heating", tenantShareEur: 800, estimated: false },
    ]);
    expect(checkR6Estimated(input)).toEqual([]);
  });

  it("flags check with 15% cut when heating or water usage is estimated", () => {
    const input = makeInput([
      { ...baseItem, nameDe: "Heizkosten", nameEn: "Heating", category: "heating", tenantShareEur: 800, estimated: true },
      { ...baseItem, nameDe: "Warmwasser", nameEn: "Hot water", category: "hot_water", tenantShareEur: 200, estimated: true },
    ]);
    const findings = checkR6Estimated(input);
    expect(findings).toHaveLength(2);
    expect(findings[0]?.status).toBe("check");
    expect(findings[0]?.amountAtRiskEur).toBe(120);
    expect(findings[1]?.amountAtRiskEur).toBe(30);
    expect(findings[0]?.legalRef).toBe("§ 12 HeizkostenV");
  });

  it("does not apply HeizkostenV 15% cut to non-metered categories like property tax", () => {
    const input = makeInput([
      { ...baseItem, nameDe: "Grundsteuer", nameEn: "Property tax", category: "property_tax", tenantShareEur: 200, estimated: true },
    ]);
    expect(checkR6Estimated(input)).toEqual([]);
  });
});
