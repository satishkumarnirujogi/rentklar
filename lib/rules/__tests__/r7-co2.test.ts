import { describe, expect, it } from "vitest";
import { checkR7Co2 } from "@/lib/rules/r7-co2";
import type { HeatingType } from "@/lib/schemas/bill";
import type { RuleInput } from "@/lib/rules/types";

function makeInput(
  heatingType: HeatingType,
  co2InfoPresent: boolean,
  periodEnd = "2024-12-31",
): RuleInput {
  return {
    flatSizeM2: 60,
    monthlyAdvanceEur: 150,
    receivedOn: "2025-05-01",
    moveInOn: null,
    bill: {
      periodStart: "2024-01-01",
      periodEnd,
      billDate: "2025-04-20",
      totalCostEur: 2000,
      advancesPaidEur: 1800,
      balanceEur: 200,
      heatingType,
      heating: {
        totalEur: 1000,
        consumptionSharePct: 70,
        areaSharePct: 30,
        co2InfoPresent,
      },
      items: [
        {
          nameDe: "Heizkosten",
          nameEn: "Heating",
          category: "heating",
          buildingTotalEur: null,
          distributionKey: "consumption",
          keyDetail: null,
          tenantShareEur: 800,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
        {
          nameDe: "Warmwasser",
          nameEn: "Hot water",
          category: "hot_water",
          buildingTotalEur: null,
          distributionKey: "consumption",
          keyDetail: null,
          tenantShareEur: 200,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
      ],
      fieldConfidence: {},
    },
  };
}

describe("R7: CO2 cost split (§ 7 (4) CO2KostAufG)", () => {
  it("passes when CO2 info is present on a gas or oil bill", () => {
    expect(checkR7Co2(makeInput("gas", true))).toEqual([]);
  });

  it("flags check with 3% cut when CO2 info is missing on gas or oil heating from 2023+", () => {
    const findings = checkR7Co2(makeInput("oil", false, "2024-12-31"));
    expect(findings).toHaveLength(1);
    expect(findings[0]?.ruleId).toBe("R7");
    expect(findings[0]?.status).toBe("check");
    expect(findings[0]?.amountAtRiskEur).toBe(30);
    expect(findings[0]?.legalRef).toBe("§ 7 (4) CO2KostAufG");
  });

  it("skips heat_pump/electric heating or periods ending before 2023", () => {
    expect(checkR7Co2(makeInput("heat_pump", false))).toEqual([]);
    expect(checkR7Co2(makeInput("gas", false, "2022-12-31"))).toEqual([]);
  });
});
