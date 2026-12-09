export const CROSSCHECK_TRANSCRIPT_PROMPT = `Transcribe all of the text in this scanned German utility bill page, in reading order.
Copy every number, date, euro amount and word exactly as printed, even if it looks wrong.
Keep German number formatting (1.234,56). Do not translate. Do not add anything.
Return plain text only.`;

/** Builds the strict JSON structuring prompt from OCR Markdown text. */
export function buildStructuringPrompt(ocrText: string): string {
  return `You extract data deterministically from a German residential utility bill (Nebenkostenabrechnung / Betriebskostenabrechnung).
The text below came from OCR and may contain Markdown tables.

Rules:
- Return only JSON that matches the schema. No commentary.
- Use only values printed in the text. Never calculate, guess or fill in a value that is not there. Use null when a value is missing.
- Be 100% consistent and literal: extract EVERY cost line item that has a tenant share, in the exact printed order, without merging or skipping any row.
- Keep the German nameDe exactly as printed.
- Convert German numbers to plain numbers: "1.234,56 €" becomes 1234.56.
- Dates as YYYY-MM-DD.
- flatSizeM2: extract the tenant's apartment area in m² if printed (for example Wohnfläche or tenant m² share), otherwise null.
- balanceEur is positive when the tenant must pay (Nachzahlung) and negative for a credit (Guthaben).
- Set estimated to true ONLY if the printed line explicitly says geschätzt, Schätzung, or hochgerechnet. Otherwise false.
- Heating & CO2: check carefully for consumptionSharePct and areaSharePct (e.g. 70/30 or 50/50) and set co2InfoPresent to true only if CO2, Kohlendioxid, or CO2KostAufG split info is explicitly printed.
- confidence is your certainty that the value was read correctly, from 0 to 1. Use below 0.7 when the text is unclear.
- Required JSON shape:
  {
    "periodStart": "YYYY-MM-DD",
    "periodEnd": "YYYY-MM-DD",
    "billDate": "YYYY-MM-DD" | null,
    "flatSizeM2": number | null,
    "totalCostEur": number,
    "advancesPaidEur": number,
    "balanceEur": number,
    "heatingType": "gas" | "oil" | "district" | "heat_pump" | "electric" | "other" | "unknown",
    "heating": {
      "totalEur": number | null,
      "consumptionSharePct": number | null,
      "areaSharePct": number | null,
      "co2InfoPresent": boolean
    },
    "items": [
      {
        "nameDe": string,
        "buildingTotalEur": number | null,
        "distributionKey": "area" | "persons" | "units" | "consumption" | "mixed" | "other" | "unknown",
        "keyDetail": string | null,
        "tenantShareEur": number,
        "estimated": boolean,
        "confidence": number,
        "sourcePage": number (integer >= 1)
      }
    ],
    "fieldConfidence": { [fieldName: string]: number }
  }
- If the document is not a utility bill, return {"error": "not_a_bill"}.

OCR text:
<<<${ocrText}>>>`;
}

/** Builds Prompt #5 to extract agreed operating cost clauses from a rental contract. */
export function buildContractPrompt(ocrText: string): string {
  return `The text below is a German residential rental contract (Mietvertrag), from OCR.
Find the section about operating costs (Betriebskosten / Nebenkosten).
Return JSON: {"referencesBetrKV": boolean, "listedCostTypes": [category], "quotes": [string]}
- referencesBetrKV is true if the contract refers to the Betriebskostenverordnung or § 2 BetrKV.
- listedCostTypes uses the categories: heating, hot_water, cold_water_sewage, waste, street_cleaning, building_cleaning, caretaker, garden, lighting, chimney, insurance, property_tax, elevator, cable_tv, administration, repairs, reserves, bank_fees, other (only for costs the contract names).
- quotes holds the exact sentences you used, so the user can check them.
Return only JSON. Use only what is written.

Contract text:
<<<${ocrText}>>>`;
}

export function buildCategoryPrompt(names: string[]): string {
  return `Map each German utility bill item name to one category and a short English name.
Categories: heating, hot_water, cold_water_sewage, waste, street_cleaning, building_cleaning,
caretaker, garden, lighting, chimney, insurance, property_tax, elevator, cable_tv,
administration, repairs, reserves, bank_fees, other.
Return JSON: [{"nameDe": "...", "category": "...", "nameEn": "..."}]. If unsure, use "other".
Names: ${JSON.stringify(names)}`;
}
