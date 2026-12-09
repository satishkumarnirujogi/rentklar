import { describe, expect, it } from "vitest";
import { lookupGermanCategory } from "@/lib/categories";

describe("lookupGermanCategory", () => {
  it("maps standard operating costs cleanly", () => {
    expect(lookupGermanCategory("Grundsteuer")).toEqual({
      category: "property_tax",
      nameEn: "Property tax",
    });
    expect(lookupGermanCategory("Müllabfuhr / Abfallgebühren")).toEqual({
      category: "waste",
      nameEn: "Waste collection",
    });
    expect(lookupGermanCategory("Allgemeinstrom Treppenhaus")).toEqual({
      category: "lighting",
      nameEn: "Common lighting",
    });
  });

  it("maps non-chargeable landlord cost types accurately", () => {
    expect(lookupGermanCategory("Verwaltungskosten")?.category).toBe(
      "administration",
    );
    expect(lookupGermanCategory("Instandhaltungsrücklage")?.category).toBe(
      "reserves",
    );
    expect(lookupGermanCategory("Reparatur Dachrinne")?.category).toBe(
      "repairs",
    );
    expect(lookupGermanCategory("Kontoführungsgebühren")?.category).toBe(
      "bank_fees",
    );
  });

  it("distinguishes warm water from cold water and returns null for unknowns", () => {
    expect(lookupGermanCategory("Warmwasserkosten")?.category).toBe("hot_water");
    expect(lookupGermanCategory("Kaltwasser / Abwasser")?.category).toBe(
      "cold_water_sewage",
    );
    expect(lookupGermanCategory("Unbekannte Sonderposition XYZ")).toBeNull();
  });
});
