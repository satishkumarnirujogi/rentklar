import { describe, expect, it } from "vitest";
import {
  compareOcrAndTranscript,
  extractAmounts,
  extractDates,
} from "@/lib/ai/crosscheck";

describe("crosscheck comparator", () => {
  it("normalizes German and ISO dates and amounts", () => {
    const text =
      "Abrechnung vom 12.05.2025 für 2024-01-01 bis 31.12.2024. Summe 1.234,56 € und 89,10 €.";
    expect(Array.from(extractDates(text))).toEqual([
      "2024-01-01",
      "2025-05-12",
      "2024-12-31",
    ]);
    expect(Array.from(extractAmounts(text))).toEqual([1234.56, 89.1]);
  });

  it("flags amounts and dates present in only one reading", () => {
    const ocr = "Zeitraum 01.01.2024 - 31.12.2024. Grundsteuer 160,00 € Nachzahlung 214,00 €.";
    const transcript =
      "Zeitraum 01.01.2024 - 31.12.2024. Grundsteuer 160,00 € Nachzahlung 241,00 €. Datum 14.05.2025.";

    const flags = compareOcrAndTranscript(ocr, transcript);
    expect(flags.mismatchedAmounts).toEqual([214, 241]);
    expect(flags.mismatchedDates).toEqual(["2025-05-14"]);
  });

  it("returns no flags when transcript is empty", () => {
    const flags = compareOcrAndTranscript("Summe 500,00 €", "");
    expect(flags).toEqual({ mismatchedAmounts: [], mismatchedDates: [] });
  });
});
