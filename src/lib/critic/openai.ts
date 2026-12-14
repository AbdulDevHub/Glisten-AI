import "server-only";

import { zodTextFormat } from "openai/helpers/zod";

import { AiError } from "@/lib/ai/errors";
import { getOpenAi, openAiError, openAiInput } from "@/lib/ai/openai";
import type { Runner } from "@/lib/ai/runner";
import type { AiPart } from "@/lib/ai/stream";
import { critiqueOutputSchema } from "@/lib/critic/types";

/** The critic on someone's own OpenAI key. */
export async function reviewWithOpenAi(
  { model, apiKey }: Runner,
  system: string,
  parts: AiPart[],
) {
  if (!apiKey) throw new AiError("Your OpenAI key is missing.");
  try {
    const response = await getOpenAi(apiKey).responses.create({
      model,
      store: false,
      max_output_tokens: 25_000,
      reasoning: { effort: "high" },
      instructions: system,
      input: openAiInput(parts),
      text: { format: zodTextFormat(critiqueOutputSchema, "critique") },
    });

    if (response.incomplete_details?.reason === "max_output_tokens") {
      throw new AiError("The review ran too long and was cut off. Try again.");
    }
    const refused = response.output.some(
      (item) =>
        item.type === "message" &&
        item.content.some(({ type }) => type === "refusal"),
    );
    if (refused || response.incomplete_details?.reason === "content_filter") {
      throw new AiError("The AI declined to review this image.");
    }
    return {
      output: parseOutput(response.output_text),
      tokens: response.usage && {
        input: response.usage.input_tokens,
        output: response.usage.output_tokens,
      },
    };
  } catch (error) {
    throw openAiError(error);
  }
}

function parseOutput(text: string) {
  try {
    return critiqueOutputSchema.parse(JSON.parse(text));
  } catch {
    throw new AiError("The AI's answer couldn't be read. Try again.");
  }
}
