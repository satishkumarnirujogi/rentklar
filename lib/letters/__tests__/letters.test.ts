import { describe, expect, it } from "vitest";
import { buildObjectionLetter, getObjectionFindings } from "@/lib/letters/objection";
import { buildReceiptsLetter } from "@/lib/letters/receipts";
import type { Finding } from "@/lib/schemas/finding";

const sampleAddress = {
  tenantName: "Max Mustermann",
  tenantAddress: "Musterstraße 12\n10115 Berlin",
  landlordName: "Müller Hausverwaltung GmbH",
  landlordAddress: "Schloßallee 5\n10117 Berlin",
  flatAddress: "Musterstraße 12, 3. OG links, 10115 Berlin",
  city: "Berlin",
  today: "2026-12-09",
  replyBy: "2026-12-23",
};

const sampleBill = {
  periodStart: "2024-01-01",
  periodEnd: "2024-12-31",
  billDate: "2025-05-15",
  receivedOn: "2026-02-01",
};

const sampleFindings: Finding[] = [
  {
    ruleId: "R1",
    status: "likely_error",
    amountAtRiskEur: 240,
    itemsAffected: [],
    summaryKey: "rules.R1.summary",
    explanationKey: "rules.R1.explanation",
    values: { periodEnd: "2024-12-31", deadline: "2025-12-31", receivedOn: "2026-02-01" },
    legalRef: "§ 556 (3) BGB",
  },
  {
    ruleId: "R3",
    status: "likely_error",
    amountAtRiskEur: 164,
    itemsAffected: [0],
    summaryKey: "rules.R3.summary",
    explanationKey: "rules.R3.explanation",
    values: { itemEn: "Administration", itemDe: "Verwaltungskosten", amount: "164.00", category: "administration" },
    legalRef: "§ 1 BetrKV",
  },
  {
    ruleId: "R8",
    status: "check",
    amountAtRiskEur: 0,
    itemsAffected: [1],
    summaryKey: "rules.R8.summary",
    explanationKey: "rules.R8.explanation",
    values: { itemEn: "Waste collection", perM2: "0.75", typicalRange: "0.10 to 0.28 €/m²" },
    legalRef: "Benchmark data",
  },
];

describe("Bilingual German/English letters", () => {
  it("excludes R8 from objection letters and preserves German umlauts", () => {
    const eligible = getObjectionFindings(sampleFindings);
    expect(eligible.map((f) => f.ruleId)).toEqual(["R1", "R3"]);

    const letter = buildObjectionLetter({
      address: sampleAddress,
      bill: sampleBill,
      selectedFindings: sampleFindings,
    });

    const fullDe = `${letter.senderBlock}\n${letter.recipientBlock}\n${letter.subjectDe}\n${letter.paragraphs.map((p) => p.de).join("\n")}`;
    expect(fullDe).toContain("Widerspruch gegen die Betriebskostenabrechnung");
    expect(fullDe).toContain("§ 556 Abs. 3 BGB");
    expect(fullDe).toContain("Verwaltungskosten");
    expect(fullDe).toContain("Müller Hausverwaltung GmbH");
    expect(fullDe).toContain("Musterstraße 12");
    expect(fullDe).not.toContain("0.75");
  });

  it("builds aligned Belegeinsicht paragraphs including R8 items", () => {
    const letter = buildReceiptsLetter({
      address: sampleAddress,
      bill: sampleBill,
      selectedItems: [
        { index: 1, nameDe: "Müllabfuhr", nameEn: "Waste collection", amountEur: 540 },
      ],
    });

    expect(letter.subjectDe).toContain("Bitte um Belegeinsicht");
    expect(letter.paragraphs.every((p) => p.de.length > 0 && p.en.length > 0)).toBe(true);
    expect(letter.paragraphs.map((p) => p.de).join("\n")).toContain("Müllabfuhr (540.00 €)");
  });
});
