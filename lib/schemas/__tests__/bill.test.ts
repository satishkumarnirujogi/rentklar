import { describe, expect, it } from "vitest";
import { BillSchema } from "@/lib/schemas/bill";

describe("BillSchema", () => {
  it("accepts a valid extracted German utility bill", () => {
    const valid = {
      periodStart: "2024-01-01",
      periodEnd: "2024-12-31",
      billDate: "2025-05-12",
      totalCostEur: 2450.5,
      advancesPaidEur: 2160,
      balanceEur: 290.5,
      heatingType: "gas",
      heating: {
        totalEur: 980.2,
        consumptionSharePct: 70,
        areaSharePct: 30,
        co2InfoPresent: true,
      },
      items: [
        {
          nameDe: "Grundsteuer",
          buildingTotalEur: 3200,
          distributionKey: "area",
          keyDetail: "62 m² of 1,240 m²",
          tenantShareEur: 160,
          estimated: false,
          confidence: 0.96,
          sourcePage: 1,
        },
      ],
      fieldConfidence: {
        periodStart: 0.99,
        totalCostEur: 0.95,
      },
    };

    expect(BillSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects empty items or non-ISO dates", () => {
    const invalid = {
      periodStart: "01.01.2024",
      periodEnd: "2024-12-31",
      billDate: null,
      totalCostEur: 100,
      advancesPaidEur: 100,
      balanceEur: 0,
      heatingType: "gas",
      heating: {
        totalEur: null,
        consumptionSharePct: null,
        areaSharePct: null,
        co2InfoPresent: false,
      },
      items: [],
      fieldConfidence: {},
    };

    expect(BillSchema.safeParse(invalid).success).toBe(false);
  });
});
