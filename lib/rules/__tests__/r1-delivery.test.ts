import { describe, expect, it } from "vitest";
import { checkR1Delivery } from "@/lib/rules/r1-delivery";
import type { RuleInput } from "@/lib/rules/types";

function makeInput(overrides: Partial<RuleInput["bill"]> = {}, receivedOn = "2025-06-01"): RuleInput {
  return {
    flatSizeM2: 60,
    monthlyAdvanceEur: 180,
    receivedOn,
    moveInOn: null,
    bill: {
      periodStart: "2024-01-01",
      periodEnd: "2024-12-31",
      billDate: "2025-05-15",
      totalCostEur: 2400,
      advancesPaidEur: 2160,
      balanceEur: 240,
      heatingType: "gas",
      heating: { totalEur: 900, consumptionSharePct: 70, areaSharePct: 30, co2InfoPresent: true },
      items: [],
      fieldConfidence: {},
      ...overrides,
    },
  };
}

describe("R1: Bill delivery deadline (§ 556 (3) BGB)", () => {
  it("passes when bill is received within 12 months of periodEnd", () => {
    expect(checkR1Delivery(makeInput({}, "2025-12-31"))).toEqual([]);
  });

  it("flags likely_error for full balance when delivered after 12-month deadline", () => {
    const findings = checkR1Delivery(makeInput({ balanceEur: 312.5 }, "2026-01-05"));
    expect(findings).toHaveLength(1);
    expect(findings[0]?.ruleId).toBe("R1");
    expect(findings[0]?.status).toBe("likely_error");
    expect(findings[0]?.amountAtRiskEur).toBe(312.5);
    expect(findings[0]?.legalRef).toBe("§ 556 (3) BGB");
  });

  it("does not flag a back-payment error when balance is a credit (<= 0) even if late", () => {
    const findings = checkR1Delivery(makeInput({ balanceEur: -150 }, "2026-02-01"));
    expect(findings).toEqual([]);
  });
});
