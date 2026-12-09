import "server-only";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export interface AiConfig {
  openRouterApiKey: string;
  ocrEngine: string;
  modelStructure: string;
  modelCrosscheck: string;
  modelFallback: string;
}

/** Reads all AI provider and model configuration from environment variables. */
export function getAiConfig(): AiConfig {
  return {
    openRouterApiKey: requireEnv("OPENROUTER_API_KEY"),
    ocrEngine: process.env.OCR_ENGINE ?? "mistral-ocr",
    modelStructure: process.env.MODEL_STRUCTURE ?? "deepseek/deepseek-v4.1-flash",
    modelCrosscheck: process.env.MODEL_CROSSCHECK ?? "deepseek/deepseek-v4.1-flash",
    modelFallback: process.env.MODEL_FALLBACK ?? "anthropic/claude-opus-5.5",
  };
}
