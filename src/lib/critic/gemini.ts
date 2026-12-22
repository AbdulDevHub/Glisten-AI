import "server-only";

import { z } from "zod";

import { AiError } from "@/lib/ai/errors";
import {
  callGemini,
  geminiText,
  geminiTokens,
  type GeminiChunk,
} from "@/lib/ai/gemini";
import type { Runner } from "@/lib/ai/runner";
import { critiqueOutputSchema, type CapturedImage } from "@/lib/critic/types";

const TIMEOUT_MS = 150_000;

/** The critic on someone's own Gemini key, or on ours (see geminiStandsIn). */
export async function reviewWithGemini(
  runner: Runner,
  system: string,
  images: { label: string; image: CapturedImage }[],
  instruction: string,
) {
  const parts = [
    ...images.flatMap(({ label, image }) => [
      { text: label },
      {
        inlineData: {
          mimeType: image.contentType,
          data: image.data.toString("base64"),
        },
      },
    ]),
    { text: instruction },
  ];
  const response = await callGemini(
    runner,
    "generateContent",
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(critiqueOutputSchema),
      },
    },
    AbortSignal.timeout(TIMEOUT_MS),
  );

  try {
    const data = (await response.json()) as GeminiChunk;
    const candidate = data.candidates?.[0];
    if (data.promptFeedback?.blockReason || !candidate) {
      throw new AiError("Gemini declined to review this image.");
    }
    if (candidate.finishReason === "MAX_TOKENS") {
      throw new AiError("The review ran too long and was cut off. Try again.");
    }
    return {
      output: critiqueOutputSchema.parse(JSON.parse(geminiText(data))),
      tokens: geminiTokens(data),
    };
  } catch (error) {
    if (error instanceof AiError) throw error;
    console.error("[critic] unreadable Gemini answer:", error);
    throw new AiError("Gemini's answer couldn't be read. Try again.");
  }
}
