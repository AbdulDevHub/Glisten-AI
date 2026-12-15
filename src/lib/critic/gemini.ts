import "server-only";

import { z } from "zod";

import { AiError } from "@/lib/ai/errors";
import { callGemini, geminiText, type GeminiChunk } from "@/lib/ai/gemini";
import {
  critiqueOutputSchema,
  type CapturedImage,
  type CritiqueOutput,
} from "@/lib/critic/types";

const TIMEOUT_MS = 150_000;

/** The critic's Gemini path: for testing only (see geminiStandsIn). */
export async function reviewWithGemini(
  system: string,
  images: { label: string; image: CapturedImage }[],
  instruction: string,
): Promise<CritiqueOutput> {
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
    return critiqueOutputSchema.parse(JSON.parse(geminiText(data)));
  } catch (error) {
    if (error instanceof AiError) throw error;
    console.error("[critic] unreadable Gemini answer:", error);
    throw new AiError("Gemini's answer couldn't be read. Try again.");
  }
}
