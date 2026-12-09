import type { Finding } from "@/lib/schemas/finding";

export type LetterKind = "objection" | "receipts";

export interface LetterParagraph {
  de: string;
  en: string;
}

export interface LetterAddressFields {
  tenantName: string;
  tenantAddress: string;
  landlordName: string;
  landlordAddress: string;
  flatAddress: string;
  city: string;
  today: string;
  replyBy: string;
}

export interface LetterBillContext {
  periodStart: string;
  periodEnd: string;
  billDate: string;
  receivedOn: string;
}

export interface BuiltLetter {
  subjectDe: string;
  subjectEn: string;
  paragraphs: LetterParagraph[];
  senderBlock: string;
  recipientBlock: string;
  dateLine: string;
}

export interface SelectableObjectionFinding {
  index: number;
  finding: Finding;
}

export interface SelectableReceiptItem {
  index: number;
  nameDe: string;
  nameEn: string;
  amountEur: number;
}
