import { z } from "zod";

export const COST_CATEGORIES = [
  "heating",
  "hot_water",
  "cold_water_sewage",
  "waste",
  "street_cleaning",
  "building_cleaning",
  "caretaker",
  "garden",
  "lighting",
  "chimney",
  "insurance",
  "property_tax",
  "elevator",
  "cable_tv",
  "administration",
  "repairs",
  "reserves",
  "bank_fees",
  "other",
] as const;

export const CostCategorySchema = z.enum(COST_CATEGORIES);
export type CostCategory = z.infer<typeof CostCategorySchema>;

interface CategoryRule {
  keywords: string[];
  category: CostCategory;
  nameEn: string;
}

const GERMAN_CATEGORY_RULES: CategoryRule[] = [
  {
    keywords: ["instandhaltungsrücklage", "rücklage", "erhaltungsrücklage"],
    category: "reserves",
    nameEn: "Maintenance reserves",
  },
  {
    keywords: ["verwaltung", "hausverwaltung", "verwaltungskosten", "verwaltergebühr"],
    category: "administration",
    nameEn: "Administration costs",
  },
  {
    keywords: ["reparatur", "instandhaltung", "instandsetzung", "sanierung"],
    category: "repairs",
    nameEn: "Repairs and maintenance",
  },
  {
    keywords: ["kontoführung", "bankgebühr", "kontogebühr"],
    category: "bank_fees",
    nameEn: "Bank account fees",
  },
  {
    keywords: ["warmwasser", "warmwasserkosten", "wassererwärmung"],
    category: "hot_water",
    nameEn: "Hot water",
  },
  {
    keywords: ["heizung", "heizkosten", "fernwärme", "brennstoff", "erdgas", "heizöl"],
    category: "heating",
    nameEn: "Heating",
  },
  {
    keywords: ["kaltwasser", "frischwasser", "wasserversorgung", "abwasser", "niederschlagswasser", "entwässerung", "wasser/abwasser", "wasser"],
    category: "cold_water_sewage",
    nameEn: "Water and sewage",
  },
  {
    keywords: ["müll", "müllabfuhr", "abfall", "abfallbeseitigung", "restmüll", "biomüll"],
    category: "waste",
    nameEn: "Waste collection",
  },
  {
    keywords: ["straßenreinigung", "winterdienst", "schneebeseitigung", "streudienst"],
    category: "street_cleaning",
    nameEn: "Street cleaning and winter service",
  },
  {
    keywords: ["gebäudereinigung", "hausreinigung", "treppenhausreinigung", "ungezieferbekämpfung"],
    category: "building_cleaning",
    nameEn: "Building cleaning",
  },
  {
    keywords: ["hauswart", "hausmeister", "hausbetreuung"],
    category: "caretaker",
    nameEn: "Caretaker",
  },
  {
    keywords: ["garten", "gartenpflege", "grünanlagen"],
    category: "garden",
    nameEn: "Garden maintenance",
  },
  {
    keywords: ["allgemeinstrom", "beleuchtung", "hausstrom", "treppenhausstrom"],
    category: "lighting",
    nameEn: "Common lighting",
  },
  {
    keywords: ["schornsteinfeger", "kaminkehrer", "immissionsschutz", "abgasmessung"],
    category: "chimney",
    nameEn: "Chimney sweep",
  },
  {
    keywords: ["versicherung", "wohngebäudeversicherung", "gebäudeversicherung", "haftpflicht"],
    category: "insurance",
    nameEn: "Building insurance",
  },
  {
    keywords: ["grundsteuer"],
    category: "property_tax",
    nameEn: "Property tax",
  },
  {
    keywords: ["aufzug", "fahrstuhl", "personenaufzug", "aufzugswartung"],
    category: "elevator",
    nameEn: "Elevator",
  },
  {
    keywords: ["kabel", "breitband", "gemeinschaftsantenne", "antenne", "tv-versorgung"],
    category: "cable_tv",
    nameEn: "Cable and TV",
  },
];

/** Maps common German utility bill line names to a standard category and English label without AI. */
export function lookupGermanCategory(
  nameDe: string,
): { category: CostCategory; nameEn: string } | null {
  const normalized = nameDe.toLowerCase().trim();
  if (!normalized) return null;

  for (const rule of GERMAN_CATEGORY_RULES) {
    for (const keyword of rule.keywords) {
      if (normalized.includes(keyword)) {
        return { category: rule.category, nameEn: rule.nameEn };
      }
    }
  }

  return null;
}
