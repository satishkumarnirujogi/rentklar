import "server-only";
import { z } from "zod";
import { CostCategorySchema } from "@/lib/categories";
import { getAiConfig } from "./config";
import { runMistralOcr } from "./ocr";
import { callOpenRouter } from "./openrouter";
import { buildContractPrompt } from "./prompts";

export const ContractAnalysisSchema = z.object({
  referencesBetrKV: z.boolean(),
  listedCostTypes: z.array(CostCategorySchema),
  quotes: z.array(z.string()),
});

export type ContractAnalysis = z.infer<typeof ContractAnalysisSchema>;

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match?.[1] ? match[1].trim() : trimmed;
}

/** Runs OCR and structured clause extraction on a German rental contract PDF. */
export async function analyzeContractPdf(
  pdfBuffer: Buffer,
): Promise<ContractAnalysis> {
  const ocrText = await runMistralOcr(pdfBuffer);
  const config = getAiConfig();

  const response = await callOpenRouter({
    model: config.modelStructure,
    messages: [{ role: "user", content: buildContractPrompt(ocrText) }],
    responseFormat: { type: "json_object" },
    temperature: 0,
  });

  const content = response.choices?.[0]?.message?.content;
  const raw =
    typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((p) => p.text ?? "").join("")
        : "";

  const parsedJson = JSON.parse(stripJsonFences(raw)) as unknown;
  return ContractAnalysisSchema.parse(parsedJson);
}
