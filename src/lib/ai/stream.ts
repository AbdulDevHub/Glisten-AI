import "server-only";

import type Anthropic from "@anthropic-ai/sdk";

import { claudeError, getClaude } from "@/lib/ai/claude";
import { AiError } from "@/lib/ai/errors";
import { callGemini, geminiText, type GeminiChunk } from "@/lib/ai/gemini";
import { getOpenAi, openAiError, openAiInput } from "@/lib/ai/openai";
import type { Runner } from "@/lib/ai/runner";
import type { TokenCount } from "@/lib/billing/credits";

export type ImageType = "image/png" | "image/jpeg" | "image/webp";
export type AiPart =
  | { type: "text"; text: string }
  | { type: "image"; contentType: ImageType; data: Buffer };

export type StreamInput = {
  runner: Runner;
  system: string;
  parts: AiPart[];
  signal: AbortSignal;
  /** Reports tokens as they're known, so a stopped run has a partial count. */
  onTokens?: (tokens: TokenCount) => void;
};

const CUT_OFF =
  "The answer ran too long and was cut off. Try a smaller request.";
const DECLINED = "The AI declined this request. Try rewording it.";

/** Streams the answer's text. Throws an AiError if it ends badly. */
export function streamText(input: StreamInput): AsyncGenerator<string> {
  switch (input.runner.provider) {
    case "gemini":
      return streamGemini(input);
    case "openai":
      return streamOpenAi(input);
    case "anthropic":
      return streamClaude(input);
  }
}

async function* streamClaude({
  runner,
  system,
  parts,
  signal,
  onTokens,
}: StreamInput) {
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
    const stream = getClaude(runner.apiKey).beta.messages.stream(
      {
        model: runner.model,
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
    let input = 0;
    for await (const event of stream) {
      if (event.type === "message_start") {
        input = event.message.usage.input_tokens;
      } else if (event.type === "message_delta") {
        onTokens?.({ input, output: event.usage.output_tokens });
      } else if (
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
    throw claudeError(error, Boolean(runner.apiKey));
  }
}

async function* streamOpenAi({
  runner,
  system,
  parts,
  signal,
  onTokens,
}: StreamInput) {
  if (!runner.apiKey) throw new AiError("Your OpenAI key is missing.");
  try {
    const stream = await getOpenAi(runner.apiKey).responses.create(
      {
        model: runner.model,
        stream: true,
        store: false,
        max_output_tokens: 64000,
        reasoning: { effort: "medium" },
        instructions: system,
        input: openAiInput(parts),
      },
      { signal },
    );
    let finished = false;
    for await (const event of stream) {
      switch (event.type) {
        case "response.output_text.delta":
          yield event.delta;
          break;
        case "response.refusal.delta":
          throw new AiError(DECLINED);
        case "response.completed":
        case "response.incomplete": {
          finished = true;
          const { usage, incomplete_details } = event.response;
          if (usage) {
            onTokens?.({
              input: usage.input_tokens,
              output: usage.output_tokens,
            });
          }
          if (incomplete_details) {
            throw new AiError(
              incomplete_details.reason === "content_filter"
                ? DECLINED
                : CUT_OFF,
            );
          }
          break;
        }
        case "response.failed":
        case "error": {
          const code =
            event.type === "error" ? event.code : event.response.error?.code;
          console.error("[ai] OpenAI run failed:", code);
          throw new AiError("OpenAI had a problem. Try again.");
        }
      }
    }
    if (!finished) throw new AiError("OpenAI's answer was cut off. Try again.");
  } catch (error) {
    throw openAiError(error);
  }
}

async function* streamGemini({ system, parts, signal, onTokens }: StreamInput) {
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
    if (chunk.usageMetadata) {
      const {
        promptTokenCount = 0,
        candidatesTokenCount = 0,
        thoughtsTokenCount = 0,
      } = chunk.usageMetadata;
      onTokens?.({
        input: promptTokenCount,
        output: candidatesTokenCount + thoughtsTokenCount,
      });
    }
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
