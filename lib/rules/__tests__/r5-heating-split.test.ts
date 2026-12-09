import { describe, expect, it } from "vitest";
import { checkR5HeatingSplit } from "@/lib/rules/r5-heating-split";
import type { RuleInput } from "@/lib/rules/types";

function makeInput(consumptionSharePct: number | null, areaSharePct: number | null): RuleInput {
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
      heating: {
        totalEur: 900,
        consumptionSharePct,
        areaSharePct,
        co2InfoPresent: true,
      },
      items: [],
      fieldConfidence: {},
    },
  };
}

describe("R5: Heating split (§ 7 HeizkostenV)", () => {
  it("passes when usage share is between 50% and 70%", () => {
    expect(checkR5HeatingSplit(makeInput(70, 30))).toEqual([]);
    expect(checkR5HeatingSplit(makeInput(50, 50))).toEqual([]);
  });

  it("flags check (with 0 € claimed) when usage share is outside 50 to 70%", () => {
    const findings = checkR5HeatingSplit(makeInput(30, 70));
    expect(findings).toHaveLength(1);
    expect(findings[0]?.ruleId).toBe("R5");
    expect(findings[0]?.status).toBe("check");
    expect(findings[0]?.amountAtRiskEur).toBe(0);
    expect(findings[0]?.legalRef).toBe("§ 7 HeizkostenV");
  });

  it("skips when consumption share is missing (null)", () => {
    expect(checkR5HeatingSplit(makeInput(null, null))).toEqual([]);
  });
});
