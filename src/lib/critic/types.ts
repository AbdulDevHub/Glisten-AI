import { z } from "zod";

/** Shapes shared by the critic's server code, database and UI. */

/** A review failure whose message is safe to show the user. */
export class ReviewError extends Error {}

export const issueCategories = [
  "spacing",
  "alignment",
  "contrast",
  "typography",
  "hierarchy",
  "accessibility",
] as const;

export const severities = ["high", "medium", "low"] as const;

/** What the model must return. Pins are percentages of the image size. */
export const critiqueOutputSchema = z.object({
  score: z
    .number()
    .int()
    .describe("Overall design quality from 0 (unusable) to 100 (excellent)."),
  summary: z
    .string()
    .describe(
      "Two or three sentences: the design's strengths and its biggest problems.",
    ),
  issues: z
    .array(
      z.object({
        imageIndex: z
          .number()
          .int()
          .describe("0-based index of the image the issue is on."),
        x: z
          .number()
          .describe("Horizontal pin position, percent of image width (0-100)."),
        y: z
          .number()
          .describe("Vertical pin position, percent of image height (0-100)."),
        category: z.enum(issueCategories),
        severity: z.enum(severities),
        title: z
          .string()
          .describe("Short name for the problem, under 10 words."),
        explanation: z
          .string()
          .describe("What is wrong and why it matters, 1-3 sentences."),
        fix: z.string().describe("A concrete fix, with values where useful."),
      }),
    )
    .describe("Concrete issues, most severe first. At most 12."),
});

export type CritiqueOutput = z.infer<typeof critiqueOutputSchema>;
export type CritiqueIssue = CritiqueOutput["issues"][number];
export type Severity = (typeof severities)[number];
export type Viewport = "upload" | "desktop" | "mobile";

/** An image ready to send to the model and store. */
export type CapturedImage = {
  viewport: Viewport;
  data: Buffer;
  contentType: "image/png" | "image/jpeg" | "image/webp";
  width: number;
  height: number;
};
