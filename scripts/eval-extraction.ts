/**
 * Phase 1 extraction accuracy evaluation script.
 * Compares live OpenRouter OCR + structuring output against fixtures/bills/*.expected.json
 * whenever a matching .pdf file exists.
 *
 * Usage: npx tsx scripts/eval-extraction.ts
 */
import fs from "fs";
import path from "path";

interface ExpectedFixture {
  periodStart: string;
  periodEnd: string;
  totalCostEur: number;
  advancesPaidEur: number;
  balanceEur: number;
  items: Array<{ nameDe: string; tenantShareEur: number }>;
}

function approxEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < 0.02;
}

async function main() {
  const dir = path.resolve(process.cwd(), "fixtures/bills");
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".expected.json"))
    .sort();

  const runnable = files.filter((f) =>
    fs.existsSync(path.join(dir, f.replace(/\.expected\.json$/, ".pdf"))),
  );

  if (runnable.length === 0) {
    console.log(
      `Found ${files.length} expected JSON fixtures, 0 matching .pdf files. Add anonymized <name>.pdf next to <name>.expected.json to benchmark live extraction.`,
    );
    return;
  }

  const { extractBillFromDocuments } = await import("@/lib/ai/extract-bill");

  let keyBillsCorrect = 0;
  let totalItems = 0;
  let itemsCorrect = 0;

  for (const jsonFile of runnable) {
    const base = jsonFile.replace(/\.expected\.json$/, "");
    const pdfPath = path.join(dir, `${base}.pdf`);
    const expected = JSON.parse(
      fs.readFileSync(path.join(dir, jsonFile), "utf8"),
    ) as ExpectedFixture;

    const pdfBuffer = fs.readFileSync(pdfPath);
    const outcome = await extractBillFromDocuments({
      pdfBuffer,
      pageImageBuffers: [],
    });

    if (outcome.status !== "ok") {
      console.log(`[FAIL] ${base}: detected as not_a_bill`);
      continue;
    }

    const { bill } = outcome;
    const keyOk =
      bill.periodStart === expected.periodStart &&
      bill.periodEnd === expected.periodEnd &&
      approxEqual(bill.totalCostEur, expected.totalCostEur) &&
      approxEqual(bill.advancesPaidEur, expected.advancesPaidEur) &&
      approxEqual(bill.balanceEur, expected.balanceEur);

    if (keyOk) keyBillsCorrect += 1;

    for (const expItem of expected.items) {
      totalItems += 1;
      const match = bill.items.find(
        (i) =>
          i.nameDe.toLowerCase().includes(expItem.nameDe.toLowerCase()) ||
          expItem.nameDe.toLowerCase().includes(i.nameDe.toLowerCase()),
      );
      if (match && approxEqual(match.tenantShareEur, expItem.tenantShareEur)) {
        itemsCorrect += 1;
      }
    }

    console.log(`[${keyOk ? "PASS" : "DIFF"}] ${base}`);
  }

  console.log(
    `Key fields: ${keyBillsCorrect}/${runnable.length} (${Math.round((keyBillsCorrect / runnable.length) * 100)}%)`,
  );
  if (totalItems > 0) {
    console.log(
      `Item shares: ${itemsCorrect}/${totalItems} (${Math.round((itemsCorrect / totalItems) * 100)}%)`,
    );
  }
}

void main();
