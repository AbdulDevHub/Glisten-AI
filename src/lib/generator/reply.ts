/**
 * The generator's reply format: one sentence, then a single fenced code block.
 * Pure and dependency-free, so the server, the browser (on half-streamed text)
 * and the tests all use the same parser.
 */
export type ParsedReply = {
  /** The sentence before the code. */
  note: string;
  code: string;
  /** The code block has been closed. */
  complete: boolean;
};

const OPENING_FENCE = /(?:^|\n)```[a-z]*[ \t]*(?:\n|$)/i;
const CLOSING_FENCE = /\n```[ \t]*(?=\n|$)/g;

export function parseReply(raw: string): ParsedReply {
  const text = raw.replace(/\r\n/g, "\n");
  const opening = OPENING_FENCE.exec(text);

  if (!opening) {
    // Some models skip the fence and answer with bare code.
    if (/^\s*(?:import\b|export\b|"use client"|'use client')/.test(text)) {
      return { note: "", code: text.trim(), complete: false };
    }
    return { note: trimPartialFence(text).trim(), code: "", complete: false };
  }

  const note = text.slice(0, opening.index).trim();
  const body = text.slice(opening.index + opening[0].length);
  // The last fence closes the file: code may contain ``` inside a string.
  const closing = [...`\n${body}`.matchAll(CLOSING_FENCE)].pop();
  if (!closing) {
    return { note, code: trimPartialFence(body).trim(), complete: false };
  }
  return {
    note,
    code: `\n${body}`.slice(0, closing.index).trim(),
    complete: true,
  };
}

/** A finished reply is usable when it holds a component to render. */
export function hasComponent(code: string) {
  return /\bexport\s+default\b|\bas\s+default\b/.test(code);
}

/** Hides the first characters of a fence that is still arriving. */
function trimPartialFence(text: string) {
  return text.replace(/(^|\n)`{1,3}[a-z]*$/i, "$1");
}
