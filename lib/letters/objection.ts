import type { Finding } from "@/lib/schemas/finding";
import type {
  BuiltLetter,
  LetterAddressFields,
  LetterBillContext,
  LetterParagraph,
} from "./types";

function formatFindingParagraph(finding: Finding): LetterParagraph | null {
  const v = finding.values;
  switch (finding.ruleId) {
    case "R1":
      return {
        de: `Die Abrechnung ist mir erst am ${v.receivedOn} und damit nach Ablauf der Abrechnungsfrist von zwölf Monaten zugegangen (§ 556 Abs. 3 BGB). Eine Nachforderung ist daher ausgeschlossen, es sei denn, Sie haben die verspätete Geltendmachung nicht zu vertreten.`,
        en: `I did not receive the bill until ${v.receivedOn}, which is after the 12-month billing deadline (§ 556 (3) BGB). A back payment can therefore no longer be demanded unless the delay was not your fault.`,
      };
    case "R2":
      return {
        de: `Der Abrechnungszeitraum vom ${v.periodStart} bis ${v.periodEnd} überschreitet zwölf Monate (§ 556 Abs. 3 BGB).`,
        en: `The billing period from ${v.periodStart} to ${v.periodEnd} exceeds 12 months (§ 556 (3) BGB).`,
      };
    case "R3":
      return {
        de: `Die Position „${v.itemDe}“ (${v.amount} €) ist nach meinem Verständnis nicht als Betriebskosten umlagefähig (§ 1 Abs. 2 BetrKV).`,
        en: `The item "${v.itemDe}" (${v.amount} €) is, as far as I understand, not chargeable as an operating cost under § 1 (2) BetrKV.`,
      };
    case "R4":
      return {
        de: `Die Abrechnung ist rechnerisch nicht nachvollziehbar. Ich habe eine Differenz von ${v.diff} € festgestellt.`,
        en: `The arithmetic in the bill does not add up. I found a difference of ${v.diff} €.`,
      };
    case "R5":
      return {
        de: `Die Verteilung der Heizkosten mit ${v.pct} % nach Verbrauch entspricht nicht den Vorgaben von § 7 HeizkostenV. Bitte erläutern Sie die Verteilung.`,
        en: `Splitting ${v.pct}% of heating costs by consumption does not match § 7 HeizkostenV. Please explain the split.`,
      };
    case "R6":
      return {
        de: `Der Verbrauch für „${v.itemDe}“ wurde geschätzt. Bitte erläutern Sie die Schätzung. Soweit nicht verbrauchsabhängig abgerechnet wurde, mache ich mein Kürzungsrecht von 15 % nach § 12 Abs. 1 HeizkostenV geltend.`,
        en: `Usage for "${v.itemDe}" was estimated. Please explain why it was estimated. Where usage was not billed by reading, I claim the 15% reduction right under § 12 (1) HeizkostenV.`,
      };
    case "R7":
      return {
        de: `Die Abrechnung enthält keine Angaben zur Aufteilung der CO2-Kosten. Ich mache daher mein Kürzungsrecht von 3 % des auf mich entfallenden Heizkostenanteils nach § 7 Abs. 4 CO2KostAufG geltend.`,
        en: `The bill does not show how CO2 costs are split. I therefore claim the 3% reduction on my heating cost share under § 7 (4) CO2KostAufG.`,
      };
    case "R8":
      // Spec: R8 never goes into the objection letter; it belongs in receipts request instead.
      return null;
  }
}

/** Filters findings eligible for the Widerspruch letter (R1 to R7 only). */
export function getObjectionFindings(findings: Finding[]): Finding[] {
  return findings.filter((f) => f.ruleId !== "R8");
}

/** Builds the deterministic German Widerspruch letter paired with plain English paragraphs. */
export function buildObjectionLetter(params: {
  address: LetterAddressFields;
  bill: LetterBillContext;
  selectedFindings: Finding[];
}): BuiltLetter {
  const { address, bill, selectedFindings } = params;
  const eligible = selectedFindings
    .map(formatFindingParagraph)
    .filter((p): p is LetterParagraph => p !== null);

  const subjectDe = `Widerspruch gegen die Betriebskostenabrechnung für den Zeitraum ${bill.periodStart} bis ${bill.periodEnd}\nMietobjekt: ${address.flatAddress}`;
  const subjectEn = `Objection to the operating cost bill for the period ${bill.periodStart} to ${bill.periodEnd}\nRented flat: ${address.flatAddress}`;

  const paragraphs: LetterParagraph[] = [
    { de: "Sehr geehrte Damen und Herren,", en: "Dear Sir or Madam," },
    {
      de: `hiermit widerspreche ich der Betriebskostenabrechnung vom ${bill.billDate}, die mir am ${bill.receivedOn} zugegangen ist, aus folgenden Gründen:`,
      en: `I object to the operating cost bill dated ${bill.billDate}, which I received on ${bill.receivedOn}, for the following reasons:`,
    },
    ...eligible,
    {
      de: `Ich bitte Sie, die Abrechnung entsprechend zu korrigieren und mir eine berichtigte Abrechnung bis zum ${address.replyBy} zuzusenden.`,
      en: `Please correct the bill accordingly and send me a revised statement by ${address.replyBy}.`,
    },
    {
      de: `Mit freundlichen Grüßen\n\n${address.tenantName}`,
      en: `Yours sincerely,\n\n${address.tenantName}`,
    },
  ];

  return {
    subjectDe,
    subjectEn,
    paragraphs,
    senderBlock: `${address.tenantName}\n${address.tenantAddress}`,
    recipientBlock: `${address.landlordName}\n${address.landlordAddress}`,
    dateLine: `${address.city}, ${address.today}`,
  };
}
