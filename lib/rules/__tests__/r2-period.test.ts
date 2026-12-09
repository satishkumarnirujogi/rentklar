import { describe, expect, it } from "vitest";
import { checkR2Period } from "@/lib/rules/r2-period";
import type { RuleInput } from "@/lib/rules/types";

function makeInput(periodStart: string, periodEnd: string): RuleInput {
  return {
    flatSizeM2: 60,
    monthlyAdvanceEur: 180,
    receivedOn: "2025-05-01",
    moveInOn: null,
    bill: {
      periodStart,
      periodEnd,
      billDate: "2025-04-20",
      totalCostEur: 2000,
      advancesPaidEur: 1800,
      balanceEur: 200,
      heatingType: "gas",
      heating: { totalEur: 800, consumptionSharePct: 70, areaSharePct: 30, co2InfoPresent: true },
      items: [],
      fieldConfidence: {},
    },
  };
}

describe("R2: Billing period length (§ 556 (3) BGB)", () => {
  it("passes for a standard 12-month period", () => {
    expect(checkR2Period(makeInput("2023-07-01", "2024-06-30"))).toEqual([]);
  });

  it("flags likely_error when period exceeds 12 months", () => {
    const findings = checkR2Period(makeInput("2024-01-01", "2025-01-31"));
    expect(findings).toHaveLength(1);
    expect(findings[0]?.ruleId).toBe("R2");
    expect(findings[0]?.status).toBe("likely_error");
    expect(findings[0]?.legalRef).toBe("§ 556 (3) BGB");
  });

  it("allows leap-year 366-day 12-month period (2024-01-01 to 2024-12-31)", () => {
    expect(checkR2Period(makeInput("2024-01-01", "2024-12-31"))).toEqual([]);
  });
});
