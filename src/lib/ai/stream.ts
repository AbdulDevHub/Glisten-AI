import "server-only";

import type Anthropic from "@anthropic-ai/sdk";

import { claudeError, getClaude } from "@/lib/ai/claude";
import { AiError } from "@/lib/ai/errors";
import { callGemini, geminiText, type GeminiChunk } from "@/lib/ai/gemini";
import { GEMINI_TEST_MODEL } from "@/lib/ai/models";

export type ImageType = "image/png" | "image/jpeg" | "image/webp";
export type AiPart =
  | { type: "text"; text: string }
  | { type: "image"; contentType: ImageType; data: Buffer };

export type StreamInput = {
  model: string;
  system: string;
  parts: AiPart[];
  signal: AbortSignal;
};

const CUT_OFF =
  "The answer ran too long and was cut off. Try a smaller request.";
const DECLINED = "The AI declined this request. Try rewording it.";

/** Streams the answer's text. Throws an AiError if it ends badly. */
export function streamText(input: StreamInput): AsyncGenerator<string> {
  return input.model === GEMINI_TEST_MODEL
    ? streamGemini(input)
    : streamClaude(input);
}

async function* streamClaude({ model, system, parts, signal }: StreamInput) {
  const content = parts.map((part): Anthropic.Beta.BetaContentBlockParam =>
    part.type === "text"
      ? part
      : {
          type: "image",
          source: {
            type: "base64",
            media_type: part.contentType,
            data: part.data.toString("base64"),
          },
        },
  );

  try {
    const stream = getClaude().beta.messages.stream(
      {
        model,
        max_tokens: 64000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        // Medium keeps a full page inside the route's 300 s limit.
        output_config: { effort: "medium" },
        system,
        messages: [{ role: "user", content }],
      },
      { signal },
    );
    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
    const { stop_reason } = await stream.finalMessage();
    if (stop_reason === "refusal") throw new AiError(DECLINED);
    if (stop_reason === "max_tokens") throw new AiError(CUT_OFF);
  } catch (error) {
    throw claudeError(error);
  }
}

async function* streamGemini({ system, parts, signal }: StreamInput) {
  const response = await callGemini(
    "streamGenerateContent?alt=sse",
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [
        {
          role: "user",
          parts: parts.map((part) =>
            part.type === "text"
              ? { text: part.text }
              : {
                  inlineData: {
                    mimeType: part.contentType,
                    data: part.data.toString("base64"),
                  },
                },
          ),
        },
      ],
    },
    signal,
  );

  let finishReason: string | undefined;
  for await (const chunk of readEvents(response)) {
    if (chunk.promptFeedback?.blockReason) throw new AiError(DECLINED);
    finishReason = chunk.candidates?.[0]?.finishReason ?? finishReason;
    const text = geminiText(chunk);
    if (text) yield text;
  }
  if (finishReason === "MAX_TOKENS") throw new AiError(CUT_OFF);
  if (finishReason && finishReason !== "STOP") throw new AiError(DECLINED);
}

/** Reads a server-sent event stream of JSON chunks. */
async function* readEvents(response: Response): AsyncGenerator<GeminiChunk> {
  if (!response.body) return;
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += done ? "\n" : value;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (line.startsWith("data:")) yield JSON.parse(line.slice(5));
      }
      if (done) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
