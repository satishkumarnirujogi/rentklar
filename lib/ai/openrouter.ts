import "server-only";
import { getAiConfig } from "./config";

export type OpenRouterContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file: { filename: string; file_data: string } };

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string | OpenRouterContentPart[];
}

export interface OpenRouterPlugin {
  id: "file-parser";
  pdf?: {
    engine: string;
  };
}

export interface OpenRouterRequestOptions {
  model: string;
  messages: OpenRouterMessage[];
  plugins?: OpenRouterPlugin[];
  responseFormat?: { type: "json_object" };
  disableReasoning?: boolean;
  temperature?: number;
}

export interface OpenRouterAnnotation {
  type?: string;
  text?: string;
  file?: {
    filename?: string;
    file_data?: string;
    text?: string;
    content?: string | Array<{ type?: string; text?: string }>;
  };
}

export interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>;
      annotations?: OpenRouterAnnotation[];
    };
  }>;
  error?: {
    message?: string;
    code?: string | number;
  };
}

export class OpenRouterError extends Error {
  readonly status: number;

  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

/** Calls OpenRouter chat completions with zero-data-retention enforced. */
export async function callOpenRouter(
  options: OpenRouterRequestOptions,
): Promise<OpenRouterResponse> {
  const { openRouterApiKey } = getAiConfig();

  const body: Record<string, unknown> = {
    model: options.model,
    messages: options.messages,
    temperature: options.temperature ?? 0,
    top_p: 1,
    seed: 42,
    provider: {
      data_collection: "deny",
    },
  };

  if (options.plugins) {
    body.plugins = options.plugins;
  }
  if (options.responseFormat) {
    body.response_format = options.responseFormat;
  }
  if (options.disableReasoning) {
    body.reasoning = { enabled: false };
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openRouterApiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://rentklar.vercel.app",
      "X-Title": "RentKlar",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const json = (await response.json()) as OpenRouterResponse;
  if (!response.ok || json.error) {
    throw new OpenRouterError(
      json.error?.message ?? `OpenRouter HTTP ${response.status}`,
      response.status,
    );
  }

  return json;
}
