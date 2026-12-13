import "server-only";

import { z } from "zod";

import {
  critiqueOutputSchema,
  ReviewError,
  type CapturedImage,
  type CritiqueOutput,
} from "@/lib/critic/types";

/**
 * Development-only stand-in for Claude, so the critic can be tested on
 * Gemini's free tier. Google may use free-tier input to improve its products,
 * so it never runs in a production build and shouldn't see private designs.
 */
export const GEMINI_TEST_MODEL = "gemini-3.8-flash";

const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_TEST_MODEL}:generateContent`;
const TIMEOUT_MS = 150_000;

/** Adding ANTHROPIC_API_KEY switches back to Claude. */
export function geminiStandsIn() {
  return (
    process.env.NODE_ENV === "development" &&
    Boolean(process.env.GEMINI_API_KEY) &&
    !process.env.ANTHROPIC_API_KEY
  );
}

type GeminiResponse = {
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
  promptFeedback?: { blockReason?: string };
};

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

  let response: Response;
  let body: string;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(critiqueOutputSchema),
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = await response.text();
  } catch (error) {
    console.error("[critic] Gemini request failed:", error);
    throw new ReviewError("Gemini couldn't be reached. Try again.");
  }

  if (!response.ok) {
    console.error("[critic] Gemini error:", response.status, body);
    if (response.status === 429) {
      throw new ReviewError(
        "Gemini's free limit was reached. Wait a minute, or try again tomorrow.",
      );
    }
    if (body.includes("API_KEY_INVALID") || response.status === 403) {
      throw new ReviewError("Gemini rejected the API key (GEMINI_API_KEY).");
    }
    throw new ReviewError("Gemini had a problem. Try again.");
  }

  return readAnswer(body);
}

function readAnswer(body: string): CritiqueOutput {
  try {
    const data = JSON.parse(body) as GeminiResponse;
    const candidate = data.candidates?.[0];
    if (data.promptFeedback?.blockReason || !candidate) {
      throw new ReviewError("Gemini declined to review this image.");
    }
    if (candidate.finishReason === "MAX_TOKENS") {
      throw new ReviewError(
        "The review ran too long and was cut off. Try again.",
      );
    }
    const text = (candidate.content?.parts ?? [])
      .filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("");
    return critiqueOutputSchema.parse(JSON.parse(text));
  } catch (error) {
    if (error instanceof ReviewError) throw error;
    console.error("[critic] unreadable Gemini answer:", error);
    throw new ReviewError("Gemini's answer couldn't be read. Try again.");
  }
}
