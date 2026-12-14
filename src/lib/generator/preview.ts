/**
 * Turns a generated TSX file into an HTML document: the sealed live preview,
 * and (standalone) the HTML export. Browser-side; sucrase loads on demand.
 *
 * Isolation comes from the iframe, not from this file: PreviewFrame renders the
 * result with sandbox="allow-scripts" and no allow-same-origin, so it runs in
 * its own opaque origin without our cookies, storage or DOM. The frame-src
 * header in next.config.ts stops it from navigating itself elsewhere.
 */
const REACT = "19.3.1";
const TAILWIND = "https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.5";

const importMap = {
  imports: {
    react: `https://esm.sh/react@${REACT}`,
    "react/jsx-runtime": `https://esm.sh/react@${REACT}/jsx-runtime`,
    "react-dom": `https://esm.sh/react-dom@${REACT}?deps=react@${REACT}`,
    "react-dom/client": `https://esm.sh/react-dom@${REACT}/client?deps=react@${REACT}`,
  },
};

/** No network calls or forms; images and fonts may come from any https site. */
const previewPolicy = [
  "default-src 'none'",
  `script-src 'unsafe-inline' blob: https://esm.sh ${TAILWIND}`,
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https: data:",
  "img-src https: data: blob:",
  "media-src https: data: blob:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

/** Messages the preview posts to the page around it. */
export type PreviewMessage =
  | { source: "glisten-preview"; type: "ready" }
  | { source: "glisten-preview"; type: "error"; message: string };

export function isPreviewMessage(data: unknown): data is PreviewMessage {
  if (typeof data !== "object" || data === null) return false;
  const { source, type, message } = data as Record<string, unknown>;
  if (source !== "glisten-preview") return false;
  return type === "ready" || (type === "error" && typeof message === "string");
}

/** Throws a SyntaxError-like Error when the code can't be compiled. */
export async function compileTsx(code: string) {
  const { transform } = await import("sucrase");
  return transform(code, {
    transforms: ["typescript", "jsx"],
    jsxRuntime: "automatic",
    production: true,
    disableESTransforms: true,
  }).code;
}

export async function buildPreviewDocument(
  code: string,
  { title = "Preview", standalone = false } = {},
) {
  const compiled = await compileTsx(code);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${standalone ? "" : `<meta http-equiv="Content-Security-Policy" content="${previewPolicy}">\n`}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<script type="importmap">${JSON.stringify(importMap)}</script>
<script src="${TAILWIND}"></script>
</head>
<body>
<div id="root"></div>
<script type="text/plain" id="component">
${escapeScript(compiled)}
</script>
${standalone ? "" : `<script>${previewBridge}</script>\n`}<script type="module">
${mountScript}
</script>
</body>
</html>
`;
}

/** Reports crashes to the page around it and keeps clicks from navigating. */
const previewBridge = `
const post = (message) => parent.postMessage({ source: "glisten-preview", ...message }, "*");
let crashed = false;
const fail = (error) => {
  if (crashed) return;
  crashed = true;
  post({ type: "error", message: String((error && error.message) || error).slice(0, 500) });
};
window.previewReady = () => crashed || post({ type: "ready" });
window.previewFailed = fail;
addEventListener("error", (event) => {
  // Elements report failed downloads here too; only a missing script matters.
  if (event.target === window) fail(event.error || event.message);
  else if (event.target.tagName === "SCRIPT") fail("The preview's scripts couldn't load. Check your connection.");
}, true);
addEventListener("unhandledrejection", (event) => fail(event.reason));
addEventListener("click", (event) => {
  const link = event.target.closest && event.target.closest("a[href]");
  if (!link) return;
  const href = link.getAttribute("href");
  if (href.startsWith("#") && href.length > 1) {
    const target = document.getElementById(href.slice(1));
    if (target) target.scrollIntoView({ behavior: "smooth" });
  }
  event.preventDefault();
}, true);
addEventListener("submit", (event) => event.preventDefault());
`;

/** Loads the component as its own module so syntax errors can be caught. */
const mountScript = `import { createElement } from "react";
import { createRoot } from "react-dom/client";

const failed = window.previewFailed || ((error) => console.error(error));
try {
  const source = document.getElementById("component").textContent;
  const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
  const { default: Component } = await import(url);
  if (!Component) throw new Error("The file has no default export to render.");
  createRoot(document.getElementById("root"), { onUncaughtError: failed }).render(createElement(Component));
  if (window.previewReady) requestAnimationFrame(() => window.previewReady());
} catch (error) {
  failed(error);
}`;

/** Keeps the code from closing its own <script> tag; same value in strings. */
function escapeScript(code: string) {
  return code.replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--");
}

function escapeHtml(text: string) {
  return text.replace(
    /[&<>"]/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!,
  );
}
