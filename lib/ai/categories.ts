import "server-only";
import { z } from "zod";
import {
  CostCategorySchema,
  lookupGermanCategory,
  type CostCategory,
} from "@/lib/categories";
import type { BillItem } from "@/lib/schemas/bill";
import { getAiConfig } from "./config";
import { callOpenRouter } from "./openrouter";
import { buildCategoryPrompt } from "./prompts";

export interface EnrichedBillItem extends BillItem {
  nameEn: string;
  category: CostCategory;
}

const CategoryMappingResponseSchema = z.array(
  z.object({
    nameDe: z.string(),
    category: CostCategorySchema,
    nameEn: z.string().min(1),
  }),
);

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match?.[1] ? match[1].trim() : trimmed;
}

/** Resolves category and English names via code dictionary first, using AI only for unknown names. */
export async function resolveItemCategories(
  items: BillItem[],
): Promise<EnrichedBillItem[]> {
  const resolved = new Map<string, { category: CostCategory; nameEn: string }>();
  const unknownNames: string[] = [];

  for (const item of items) {
    const known = lookupGermanCategory(item.nameDe);
    if (known) {
      resolved.set(item.nameDe, known);
    } else if (!resolved.has(item.nameDe) && !unknownNames.includes(item.nameDe)) {
      unknownNames.push(item.nameDe);
    }
  }

  if (unknownNames.length > 0) {
    try {
      const config = getAiConfig();
      const response = await callOpenRouter({
        model: config.modelStructure,
        messages: [{ role: "user", content: buildCategoryPrompt(unknownNames) }],
        temperature: 0,
      });

      const content = response.choices?.[0]?.message?.content;
      const rawText =
        typeof content === "string"
          ? content
          : Array.isArray(content)
            ? content.map((p) => p.text ?? "").join("")
            : "";

      const parsedJson = JSON.parse(stripJsonFences(rawText)) as unknown;
      const validated = CategoryMappingResponseSchema.safeParse(parsedJson);
      if (validated.success) {
        for (const entry of validated.data) {
          resolved.set(entry.nameDe, {
            category: entry.category,
            nameEn: entry.nameEn,
          });
        }
      }
    } catch {
      // Safe fallback below defaults unknown items to "other" without blocking confirmation.
    }
  }

  return items.map((item) => {
    const mapped = resolved.get(item.nameDe);
    return {
      ...item,
      category: mapped?.category ?? "other",
      nameEn: mapped?.nameEn ?? item.nameDe,
    };
  });
}
