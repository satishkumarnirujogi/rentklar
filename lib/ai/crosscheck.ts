export interface CrossCheckFlags {
  mismatchedAmounts: number[];
  mismatchedDates: string[];
}

function parseGermanOrIsoNumber(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;

  // German format like 1.234,56 or 123,45
  if (cleaned.includes(",")) {
    const normalized = cleaned.replace(/\./g, "").replace(",", ".");
    const num = Number.parseFloat(normalized);
    return Number.isFinite(num) ? Math.round(num * 100) / 100 : null;
  }

  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : null;
}

/** Extracts normalized 2-decimal currency amounts from OCR or transcript text. */
export function extractAmounts(text: string): Set<number> {
  const amounts = new Set<number>();
  const pattern = /(?:^|[^\d.,])(-?(?:\d{1,3}(?:\.\d{3})+|\d+)[.,]\d{2})(?=$|[^\d.,])/g;

  for (const match of text.matchAll(pattern)) {
    const token = match[1];
    if (!token) continue;
    const parsed = parseGermanOrIsoNumber(token);
    if (parsed !== null) {
      amounts.add(Math.abs(parsed));
    }
  }
  return amounts;
}

/** Extracts normalized YYYY-MM-DD dates from German (DD.MM.YYYY) or ISO dates. */
export function extractDates(text: string): Set<string> {
  const dates = new Set<string>();

  const isoPattern = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
  for (const m of text.matchAll(isoPattern)) {
    const [, y, mo, d] = m;
    if (y && mo && d) {
      dates.add(`${y}-${mo}-${d}`);
    }
  }

  const dePattern = /\b(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g;
  for (const m of text.matchAll(dePattern)) {
    const [, dayRaw, monthRaw, year] = m;
    if (!dayRaw || !monthRaw || !year) continue;
    const day = dayRaw.padStart(2, "0");
    const month = monthRaw.padStart(2, "0");
    const mNum = Number.parseInt(month, 10);
    const dNum = Number.parseInt(day, 10);
    if (mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
      dates.add(`${year}-${month}-${day}`);
    }
  }

  return dates;
}

/** Compares OCR text and cross-check transcript for amounts/dates present in only one reading. */
export function compareOcrAndTranscript(
  ocrText: string,
  transcriptText: string,
): CrossCheckFlags {
  if (!transcriptText.trim()) {
    return { mismatchedAmounts: [], mismatchedDates: [] };
  }

  const ocrAmounts = extractAmounts(ocrText);
  const trAmounts = extractAmounts(transcriptText);
  const mismatchedAmounts = new Set<number>();

  for (const val of ocrAmounts) {
    if (!trAmounts.has(val)) mismatchedAmounts.add(val);
  }
  for (const val of trAmounts) {
    if (!ocrAmounts.has(val)) mismatchedAmounts.add(val);
  }

  const ocrDates = extractDates(ocrText);
  const trDates = extractDates(transcriptText);
  const mismatchedDates = new Set<string>();

  for (const d of ocrDates) {
    if (!trDates.has(d)) mismatchedDates.add(d);
  }
  for (const d of trDates) {
    if (!ocrDates.has(d)) mismatchedDates.add(d);
  }

  return {
    mismatchedAmounts: Array.from(mismatchedAmounts).sort((a, b) => a - b),
    mismatchedDates: Array.from(mismatchedDates).sort(),
  };
}
