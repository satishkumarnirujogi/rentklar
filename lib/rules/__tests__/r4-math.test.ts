import { describe, expect, it } from "vitest";
import { checkR4Math } from "@/lib/rules/r4-math";
import type { RuleBillItem, RuleInput } from "@/lib/rules/types";

function makeInput(
  overrides: Partial<RuleInput["bill"]>,
  monthlyAdvanceEur: number | null = 150,
  moveInOn: string | null = null,
): RuleInput {
  const defaultItems: RuleBillItem[] = [
    {
      nameDe: "Heizung",
      nameEn: "Heating",
      category: "heating",
      buildingTotalEur: null,
      distributionKey: "consumption",
      keyDetail: null,
      tenantShareEur: 1000,
      estimated: false,
      confidence: 1,
      sourcePage: 1,
    },
    {
      nameDe: "Grundsteuer",
      nameEn: "Property tax",
      category: "property_tax",
      buildingTotalEur: null,
      distributionKey: "area",
      keyDetail: null,
      tenantShareEur: 950,
      estimated: false,
      confidence: 1,
      sourcePage: 1,
    },
  ];

  return {
    flatSizeM2: 60,
    monthlyAdvanceEur,
    receivedOn: "2025-05-01",
    moveInOn,
    bill: {
      periodStart: "2024-01-01",
      periodEnd: "2024-12-31",
      billDate: "2025-04-20",
      totalCostEur: 1950,
      advancesPaidEur: 1800,
      balanceEur: 150,
      heatingType: "gas",
      heating: { totalEur: 1000, consumptionSharePct: 70, areaSharePct: 30, co2InfoPresent: true },
      items: defaultItems,
      fieldConfidence: {},
      ...overrides,
    },
  };
}

describe("R4: Arithmetic consistency", () => {
  it("passes when item shares, total, advances, and balance add up", () => {
    expect(checkR4Math(makeInput({}))).toEqual([]);
  });

  it("flags likely_error when item shares do not match total or total - advances != balance", () => {
    const findings = checkR4Math(makeInput({ totalCostEur: 2050, balanceEur: 250 }));
    expect(findings.length).toBeGreaterThanOrEqual(1);
    expect(findings[0]?.ruleId).toBe("R4");
    expect(findings[0]?.status).toBe("likely_error");
    expect(findings[0]?.amountAtRiskEur).toBe(100);
  });

  it("allows minor 0.02 € rounding differences and skips advance check on partial move-in", () => {
    expect(checkR4Math(makeInput({ totalCostEur: 1950.02, balanceEur: 150.02 }))).toEqual([]);
    expect(
      checkR4Math(makeInput({ advancesPaidEur: 900, balanceEur: 1050 }, 150, "2024-07-01")),
    ).toEqual([]);
  });
});
