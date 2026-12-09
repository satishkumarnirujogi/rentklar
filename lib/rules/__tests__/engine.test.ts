import { describe, expect, it } from "vitest";
import { runAllRules } from "@/lib/rules";
import type { RuleInput } from "@/lib/rules/types";

function makeCleanInput(): RuleInput {
  return {
    flatSizeM2: 60,
    monthlyAdvanceEur: 180,
    receivedOn: "2025-05-15",
    moveInOn: null,
    bill: {
      periodStart: "2024-01-01",
      periodEnd: "2024-12-31",
      billDate: "2025-05-10",
      totalCostEur: 2160,
      advancesPaidEur: 2160,
      balanceEur: 0,
      heatingType: "gas",
      heating: { totalEur: 900, consumptionSharePct: 70, areaSharePct: 30, co2InfoPresent: true },
      items: [
        {
          nameDe: "Heizkosten",
          nameEn: "Heating",
          category: "heating",
          buildingTotalEur: null,
          distributionKey: "consumption",
          keyDetail: null,
          tenantShareEur: 900,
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
          tenantShareEur: 180,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
        {
          nameDe: "Kaltwasser",
          nameEn: "Water and sewage",
          category: "cold_water_sewage",
          buildingTotalEur: null,
          distributionKey: "consumption",
          keyDetail: null,
          tenantShareEur: 300,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
        {
          nameDe: "Müllabfuhr",
          nameEn: "Waste collection",
          category: "waste",
          buildingTotalEur: null,
          distributionKey: "area",
          keyDetail: null,
          tenantShareEur: 180,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
        {
          nameDe: "Gebäudeversicherung",
          nameEn: "Building insurance",
          category: "insurance",
          buildingTotalEur: null,
          distributionKey: "area",
          keyDetail: null,
          tenantShareEur: 200,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
        {
          nameDe: "Hauswart",
          nameEn: "Caretaker",
          category: "caretaker",
          buildingTotalEur: null,
          distributionKey: "area",
          keyDetail: null,
          tenantShareEur: 240,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
        {
          nameDe: "Gebäudereinigung",
          nameEn: "Building cleaning",
          category: "building_cleaning",
          buildingTotalEur: null,
          distributionKey: "area",
          keyDetail: null,
          tenantShareEur: 160,
          estimated: false,
          confidence: 1,
          sourcePage: 1,
        },
      ],
      fieldConfidence: {},
    },
  };
}

describe("runAllRules engine", () => {
  it("returns 0 € savings and objectionDeadline = receivedOn + 12 months for a clean bill", () => {
    const res = runAllRules(makeCleanInput());
    expect(res.findings).toEqual([]);
    expect(res.savingsUpToEur).toBe(0);
    expect(res.objectionDeadline).toBe("2026-05-15");
  });

  it("is deterministic and caps savings at totalCostEur", () => {
    const input = makeCleanInput();
    input.receivedOn = "2026-02-01"; // R1 fails -> whole balanceEur
    input.bill.balanceEur = 2500;
    input.bill.totalCostEur = 2160;
    input.bill.items[0]!.estimated = true; // R6
    input.bill.heating.co2InfoPresent = false; // R7

    const first = runAllRules(input);
    const second = runAllRules(input);
    expect(first).toEqual(second);
    expect(first.savingsUpToEur).toBeLessThanOrEqual(input.bill.totalCostEur);
    expect(first.savingsUpToEur).toBe(2160);
  });
});
