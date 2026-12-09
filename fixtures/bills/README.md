# Bill Extraction Fixtures & Benchmark Harness

Place anonymized German utility bills (*Nebenkostenabrechnungen*) here to measure Phase 1 OCR and structuring accuracy against the acceptance criteria:

- Key fields (`periodStart`, `periodEnd`, `totalCostEur`, `advancesPaidEur`, `balanceEur`) correct on at least **9 of 10 bills** (90%).
- Item `tenantShareEur` correct on at least **85% of line items** across fixtures.

## Naming convention

For each test bill:

- `<name>.pdf` (black out personal names and addresses first)
- `<name>.expected.json` (matching `sample-01.expected.json`)

## Running the benchmark

1. Ensure `.env.local` has `OPENROUTER_API_KEY`.
2. Run: `npx tsx scripts/eval-extraction.ts` (if `.pdf` files are present alongside `.expected.json`).
