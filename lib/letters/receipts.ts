import type {
  BuiltLetter,
  LetterAddressFields,
  LetterBillContext,
  LetterParagraph,
  SelectableReceiptItem,
} from "./types";

/** Builds the deterministic German Belegeinsicht (receipt request) letter paired with English. */
export function buildReceiptsLetter(params: {
  address: LetterAddressFields;
  bill: LetterBillContext;
  selectedItems: SelectableReceiptItem[];
}): BuiltLetter {
  const { address, bill, selectedItems } = params;

  const subjectDe = `Bitte um Belegeinsicht zur Betriebskostenabrechnung für den Zeitraum ${bill.periodStart} bis ${bill.periodEnd}\nMietobjekt: ${address.flatAddress}`;
  const subjectEn = `Request to inspect receipts for the operating cost bill from ${bill.periodStart} to ${bill.periodEnd}\nRented flat: ${address.flatAddress}`;

  const itemLinesDe = selectedItems
    .map((item) => `- ${item.nameDe} (${item.amountEur.toFixed(2)} €)`)
    .join("\n");
  const itemLinesEn = selectedItems
    .map((item) => `- ${item.nameEn} / ${item.nameDe} (${item.amountEur.toFixed(2)} €)`)
    .join("\n");

  const paragraphs: LetterParagraph[] = [
    { de: "Sehr geehrte Damen und Herren,", en: "Dear Sir or Madam," },
    {
      de: `zur Prüfung der Betriebskostenabrechnung vom ${bill.billDate} bitte ich um Einsicht in die zugrunde liegenden Belege, insbesondere zu folgenden Positionen:`,
      en: `To check the operating cost bill dated ${bill.billDate}, I request to inspect the underlying invoices and receipts, in particular for the following items:`,
    },
    ...(selectedItems.length > 0
      ? [{ de: itemLinesDe, en: itemLinesEn }]
      : []),
    {
      de: "Bitte nennen Sie mir hierfür einen Termin innerhalb der nächsten zwei Wochen.",
      en: "Please suggest an appointment for this within the next two weeks.",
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
