import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

import {
  GEMINI_TEST_MODEL,
  reviewWithGemini,
  geminiStandsIn,
} from "@/lib/critic/gemini";
import {
  critiqueOutputSchema,
  ReviewError,
  type CapturedImage,
  type CritiqueOutput,
} from "@/lib/critic/types";

/** Hosted runs use Sonnet; "Max quality" switches to Opus (AGENTS.md). */
export const CRITIC_MODELS = {
  standard: "claude-sonnet-5-5",
  max: "claude-opus-5-5",
} as const;

/** The model a run will use; Gemini only stands in during development. */
export function criticModel(maxQuality: boolean) {
  if (geminiStandsIn()) return GEMINI_TEST_MODEL;
  return maxQuality ? CRITIC_MODELS.max : CRITIC_MODELS.standard;
}

const SYSTEM_PROMPT = `You are a senior product designer reviewing a user interface from screenshots, the way a design lead reviews a teammate's work before it ships.

Find concrete, visible problems in these categories: spacing, alignment, contrast, typography, hierarchy and accessibility. For each one:
- pin it to the exact spot on the image where it occurs (x and y as a percent of that image's width and height, measured from the top-left corner);
- rate its severity: high (hurts usability or accessibility, or looks broken), medium (noticeably weakens the design), low (polish);
- explain what is wrong and why it matters, in plain language;
- give a specific fix, with values (px, rem, hex colours, contrast ratios, font sizes) where they help.

Rules:
- Only report what you can actually see. Don't guess about hover states, animations or content outside the images.
- Prefer a few precise issues over many vague ones; at most 12, most severe first. Merge duplicates.
- If several images show the same page at different widths, report a problem once, on the image where it is clearest, unless it is specific to one width.
- The score is 0-100 for the design as shown: 90+ is polished and ready to ship, 70-89 is solid with fixable issues, 50-69 has clear problems, below 50 needs rework. Be honest; don't inflate it.
- The summary is two or three sentences: what works, then what most needs fixing.`;

const viewportLabel: Record<CapturedImage["viewport"], string> = {
  upload: "Uploaded screenshot",
  desktop: "Desktop width (1440 CSS px)",
  mobile: "Mobile width (390 CSS px, 2x pixel density)",
};

let client: Anthropic | undefined;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new ReviewError(
      "The AI service isn't connected yet (ANTHROPIC_API_KEY is missing).",
    );
  }
  // Fail well before the route's 300 s limit so the row is always closed.
  client ??= new Anthropic({ timeout: 150_000, maxRetries: 1 });
  return client;
}

export async function reviewImages(
  images: CapturedImage[],
  {
    maxQuality = false,
    pageUrl,
  }: { maxQuality?: boolean; pageUrl?: string } = {},
): Promise<{ output: CritiqueOutput; model: string }> {
  const model = criticModel(maxQuality);
  const labelled = images.map((image, index) => ({
    label: `Image ${index}: ${viewportLabel[image.viewport]}, ${image.width}x${image.height} px.`,
    image,
  }));
  const instruction = pageUrl
    ? `These are captures of ${pageUrl}. Review the design.`
    : "Review this design.";

  if (model === GEMINI_TEST_MODEL) {
    const output = await reviewWithGemini(SYSTEM_PROMPT, labelled, instruction);
    return { output: clean(output, images.length), model };
  }

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  labelled.forEach(({ label, image }) => {
    content.push({ type: "text", text: label });
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: image.contentType,
        data: image.data.toString("base64"),
      },
    });
  });
  content.push({ type: "text", text: instruction });

  try {
    const response = await getClient().beta.messages.parse({
      model,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: {
        effort: "high",
        format: betaZodOutputFormat(critiqueOutputSchema),
      },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content }],
    });

    if (response.stop_reason === "refusal") {
      throw new ReviewError("The AI declined to review this image.");
    }
    if (response.stop_reason === "max_tokens") {
      throw new ReviewError(
        "The review ran too long and was cut off. Try again.",
      );
    }
    if (!response.parsed_output) {
      throw new ReviewError("The AI's answer couldn't be read. Try again.");
    }

    return {
      output: clean(response.parsed_output, images.length),
      model: response.model,
    };
  } catch (error) {
    if (error instanceof ReviewError) throw error;
    if (error instanceof Anthropic.AuthenticationError) {
      throw new ReviewError("The AI service rejected the API key.");
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new ReviewError("The AI service is busy. Try again in a minute.");
    }
    if (error instanceof Anthropic.BadRequestError) {
      console.error("[critic] bad request:", error.message);
      throw new ReviewError("The AI service couldn't process this image.");
    }
    if (error instanceof Anthropic.APIError) {
      console.error("[critic] API error:", error.status, error.message);
      throw new ReviewError("The AI service had a problem. Try again.");
    }
    throw error;
  }
}

/** Clamp model output to valid ranges so the UI can trust it. */
function clean(output: CritiqueOutput, imageCount: number): CritiqueOutput {
  const clamp = (value: number, max: number) =>
    Math.min(max, Math.max(0, Number.isFinite(value) ? value : 0));
  return {
    score: Math.round(clamp(output.score, 100)),
    summary: output.summary.trim(),
    issues: output.issues.slice(0, 12).map((issue) => ({
      ...issue,
      imageIndex: Math.round(clamp(issue.imageIndex, imageCount - 1)),
      x: clamp(issue.x, 100),
      y: clamp(issue.y, 100),
    })),
  };
}
