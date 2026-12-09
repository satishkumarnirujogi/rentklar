import "server-only";
import type { Bill } from "@/lib/schemas/bill";
import { compareOcrAndTranscript, type CrossCheckFlags } from "./crosscheck";
import { runCrossCheckTranscript, runMistralOcr } from "./ocr";
import { extractBillJson } from "./structure";
import { resolveItemCategories, type EnrichedBillItem } from "./categories";

export type ExtractBillOutcome =
  | { status: "not_a_bill" }
  | {
      status: "ok";
      bill: Bill;
      items: EnrichedBillItem[];
      crossCheckFlags: CrossCheckFlags;
      ocrText: string;
    };

/** Runs OCR, optional image cross-check, Zod-validated structuring, and category enrichment. */
export async function extractBillFromDocuments(params: {
  pdfBuffer: Buffer;
  pageImageBuffers: Buffer[];
  forceFallback?: boolean;
}): Promise<ExtractBillOutcome> {
  const [ocrText, transcriptText] = await Promise.all([
    runMistralOcr(params.pdfBuffer),
    runCrossCheckTranscript(params.pageImageBuffers).catch(() => ""),
  ]);

  const crossCheckFlags = compareOcrAndTranscript(ocrText, transcriptText);
  const structured = await extractBillJson(ocrText, {
    forceFallback: params.forceFallback,
  });

  if (structured.kind === "not_a_bill") {
    return { status: "not_a_bill" };
  }

  const items = await resolveItemCategories(structured.bill.items);

  return {
    status: "ok",
    bill: structured.bill,
    items,
    crossCheckFlags,
    ocrText,
  };
}
