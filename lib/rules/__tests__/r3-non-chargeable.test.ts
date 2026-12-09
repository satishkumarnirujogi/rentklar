import { describe, expect, it } from "vitest";
import { checkR3NonChargeable } from "@/lib/rules/r3-non-chargeable";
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
      totalCostEur: 1500,
      advancesPaidEur: 1500,
      balanceEur: 0,
      heatingType: "gas",
      heating: { totalEur: 600, consumptionSharePct: 70, areaSharePct: 30, co2InfoPresent: true },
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

describe("R3: Non-chargeable landlord costs (§ 1 BetrKV)", () => {
  it("passes when all items are valid BetrKV operating costs", () => {
    const input = makeInput([
      { ...baseItem, nameDe: "Grundsteuer", nameEn: "Property tax", category: "property_tax", tenantShareEur: 180 },
      { ...baseItem, nameDe: "Müllabfuhr", nameEn: "Waste collection", category: "waste", tenantShareEur: 220 },
    ]);
    expect(checkR3NonChargeable(input)).toEqual([]);
  });

  it("flags administration, repairs, reserves, and bank_fees as likely_error", () => {
    const input = makeInput([
      { ...baseItem, nameDe: "Grundsteuer", nameEn: "Property tax", category: "property_tax", tenantShareEur: 180 },
      { ...baseItem, nameDe: "Hausverwaltung", nameEn: "Administration costs", category: "administration", tenantShareEur: 214 },
      { ...baseItem, nameDe: "Instandhaltungsrücklage", nameEn: "Maintenance reserves", category: "reserves", tenantShareEur: 95 },
    ]);
    const findings = checkR3NonChargeable(input);
    expect(findings).toHaveLength(2);
    expect(findings[0]?.itemsAffected).toEqual([1]);
    expect(findings[0]?.amountAtRiskEur).toBe(214);
    expect(findings[1]?.itemsAffected).toEqual([2]);
    expect(findings[1]?.amountAtRiskEur).toBe(95);
    expect(findings[0]?.legalRef).toBe("§ 1 BetrKV");
  });

  it("ignores zero-euro non-chargeable lines and catches German keywords even if category is other", () => {
    const input = makeInput([
      { ...baseItem, nameDe: "Verwaltungskosten", nameEn: "Admin", category: "other", tenantShareEur: 120 },
      { ...baseItem, nameDe: "Reparaturkosten", nameEn: "Repairs", category: "repairs", tenantShareEur: 0 },
    ]);
    const findings = checkR3NonChargeable(input);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.itemsAffected).toEqual([0]);
    expect(findings[0]?.amountAtRiskEur).toBe(120);
  });
});
