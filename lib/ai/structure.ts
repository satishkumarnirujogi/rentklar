import "server-only";
import { z } from "zod";
import { BillSchema, type Bill } from "@/lib/schemas/bill";
import { getAiConfig } from "./config";
import { callOpenRouter, type OpenRouterMessage } from "./openrouter";
import { buildStructuringPrompt } from "./prompts";

const NotABillSchema = z.object({
  error: z.literal("not_a_bill"),
});

const BillExtractionOutcomeSchema = z.union([NotABillSchema, BillSchema]);

export type BillExtractionResult =
  | { kind: "not_a_bill" }
  | { kind: "bill"; bill: Bill };

export class ExtractionValidationError extends Error {
  constructor(message: string) {
    super(message);
  }
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch?.[1] ? fenceMatch[1].trim() : trimmed;
}

function extractAssistantText(
  content: string | Array<{ type?: string; text?: string }> | undefined,
): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((p) => (typeof p.text === "string" ? p.text : "")).join("");
  }
  return "";
}

function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 8)
    .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
    .join("; ");
}

async function requestStructuredBill(
  model: string,
  messages: OpenRouterMessage[],
): Promise<{ parsed?: BillExtractionResult; errorDetail?: string }> {
  const response = await callOpenRouter({
    model,
    messages,
    responseFormat: { type: "json_object" },
    temperature: 0,
  });

  const rawText = stripJsonFences(
    extractAssistantText(response.choices?.[0]?.message?.content),
  );

  let jsonValue: unknown;
  try {
    jsonValue = JSON.parse(rawText);
  } catch (err) {
    return {
      errorDetail: `Invalid JSON syntax: ${err instanceof Error ? err.message : "parse error"}`,
    };
  }

  const validated = BillExtractionOutcomeSchema.safeParse(jsonValue);
  if (!validated.success) {
    return {
      errorDetail: `Schema validation failed: ${formatZodIssues(validated.error)}`,
    };
  }

  if ("error" in validated.data) {
    return { parsed: { kind: "not_a_bill" } };
  }

  return { parsed: { kind: "bill", bill: validated.data } };
}

/** Extracts and Zod-validates structured bill data, retrying once and falling back to Opus if needed. */
export async function extractBillJson(
  ocrText: string,
  options?: { forceFallback?: boolean },
): Promise<BillExtractionResult> {
  const config = getAiConfig();
  const baseMessages: OpenRouterMessage[] = [
    { role: "user", content: buildStructuringPrompt(ocrText) },
  ];

  if (!options?.forceFallback) {
    const first = await requestStructuredBill(config.modelStructure, baseMessages);
    if (first.parsed) return first.parsed;

    const retryMessages: OpenRouterMessage[] = [
      ...baseMessages,
      {
        role: "user",
        content: `Your previous JSON failed validation (${first.errorDetail ?? "unknown error"}). Return corrected JSON matching the schema only.`,
      },
    ];
    const second = await requestStructuredBill(config.modelStructure, retryMessages);
    if (second.parsed) return second.parsed;
  }

  const fallback = await requestStructuredBill(config.modelFallback, baseMessages);
  if (fallback.parsed) return fallback.parsed;

  throw new ExtractionValidationError(
    fallback.errorDetail ?? "Extraction failed Zod validation on fallback model",
  );
}
