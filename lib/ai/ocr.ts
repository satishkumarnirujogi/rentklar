import "server-only";
import { getAiConfig } from "./config";
import {
  callOpenRouter,
  OpenRouterError,
  type OpenRouterAnnotation,
  type OpenRouterContentPart,
} from "./openrouter";
import { CROSSCHECK_TRANSCRIPT_PROMPT } from "./prompts";

const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&(amp|lt|gt|quot|apos|nbsp);|&#39;/g, (match) => HTML_ENTITIES[match] ?? match)
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCharCode(Number.parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
}

function readAnnotationText(annotation: OpenRouterAnnotation): string {
  if (typeof annotation.text === "string" && annotation.text.trim()) {
    return annotation.text;
  }

  const file = annotation.file;
  if (!file) return "";

  if (typeof file.text === "string" && file.text.trim()) {
    return file.text;
  }
  if (typeof file.content === "string" && file.content.trim()) {
    return file.content;
  }
  if (Array.isArray(file.content)) {
    const joined = file.content
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .filter(Boolean)
      .join("\n");
    if (joined.trim()) return joined;
  }
  if (typeof file.file_data === "string" && file.file_data.trim()) {
    if (file.file_data.startsWith("data:")) {
      const commaIdx = file.file_data.indexOf(",");
      if (commaIdx !== -1) {
        const b64 = file.file_data.slice(commaIdx + 1);
        return Buffer.from(b64, "base64").toString("utf8");
      }
    }
    return file.file_data;
  }

  return "";
}

/** Runs OpenRouter's mistral-ocr file-parser plugin on a merged PDF buffer and returns Markdown text. */
export async function runMistralOcr(pdfBuffer: Buffer): Promise<string> {
  const config = getAiConfig();
  const base64Pdf = pdfBuffer.toString("base64");

  const response = await callOpenRouter({
    model: config.modelCrosscheck,
    plugins: [{ id: "file-parser", pdf: { engine: config.ocrEngine } }],
    disableReasoning: true,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: "Reply OK." },
          {
            type: "file",
            file: {
              filename: "bill.pdf",
              file_data: `data:application/pdf;base64,${base64Pdf}`,
            },
          },
        ],
      },
    ],
  });

  const message = response.choices?.[0]?.message;
  const annotations = message?.annotations ?? [];
  const extractedParts = annotations
    .map(readAnnotationText)
    .filter((text) => text.trim().length > 0);

  if (extractedParts.length > 0) {
    return decodeHtmlEntities(extractedParts.join("\n\n"));
  }

  if (typeof message?.content === "string" && message.content.trim().toUpperCase() !== "OK") {
    return decodeHtmlEntities(message.content);
  }

  throw new OpenRouterError("OCR response did not contain parsed file text");
}

/** Runs a fast second-model transcription on page images to catch OCR misreads. */
export async function runCrossCheckTranscript(
  pageImageBuffers: Buffer[],
): Promise<string> {
  if (pageImageBuffers.length === 0) {
    return "";
  }

  const config = getAiConfig();
  const parts: OpenRouterContentPart[] = [
    { type: "text", text: CROSSCHECK_TRANSCRIPT_PROMPT },
    ...pageImageBuffers.slice(0, 10).map(
      (buf): OpenRouterContentPart => ({
        type: "image_url",
        image_url: {
          url: `data:image/jpeg;base64,${buf.toString("base64")}`,
        },
      }),
    ),
  ];

  const response = await callOpenRouter({
    model: config.modelCrosscheck,
    disableReasoning: true,
    messages: [{ role: "user", content: parts }],
  });

  const content = response.choices?.[0]?.message?.content;
  if (typeof content === "string") {
    return content;
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part.text === "string" ? part.text : ""))
      .join("\n");
  }
  return "";
}
