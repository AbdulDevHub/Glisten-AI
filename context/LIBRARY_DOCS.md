# Library Docs

<!--
Purpose: project-specific rules for the third-party libraries and APIs used here, to prevent outdated or made-up API usage.
Check this before writing integration code. When a rule here conflicts with live docs, the live docs (context7 / official site) win: fix this file.
Add a section when a new non-trivial SDK is adopted.
-->

## GSAP (`gsap`, `@gsap/react`)
- `gsap.registerPlugin(useGSAP[, ScrollTrigger])` inside the client component; animations live in `useGSAP(() => {...}, { scope: ref })`.
- Elements animated in start with `opacity-0` in their classes, and the reduced-motion branch must `gsap.set` them visible.

## Next.js App Router
- Images: `next/image`. Remote image hosts must be listed in `next.config` `images.remotePatterns` (Vercel Blob in phase 4).
- In Next 15+, `params` and `searchParams` in pages and `generateMetadata` are Promises: `await` them.

## Generator preview (`sucrase`, esm.sh, `@tailwindcss/browser`)
- `sucrase` is loaded on demand in the browser (dynamic import in `src/lib/generator/preview.ts`); don't import it statically or on the server.
- The preview loads pinned versions of React from esm.sh and Tailwind's browser build from jsDelivr. Tailwind v4 runs only inside that frame; the app itself stays on 3.x. When bumping a version, change it in the import map and the CSP together.

## Anthropic API (`@anthropic-ai/sdk`)
- Models: `claude-sonnet-5-5` (default hosted), `claude-opus-5-5` ("Max quality"). Use the exact IDs and never add date suffixes.
- Thinking: `thinking: { type: "adaptive" }` with `output_config: { effort }`. `budget_tokens` and `{type:"disabled"}` return a 400 on these models.
- Structured output: `output_config: { format: {...} }` (not `output_format`). No assistant prefill (400). Forced `tool_choice` any/tool → 400.
- Stream long outputs (`client.messages.stream(...)`, `.finalMessage()`). Check `stop_reason === "refusal"` before reading content.
- Server-side fallbacks on hosted calls: beta `server-side-fallback-2026-07-01` + `fallbacks: "default"`.
- Given an `apiKey`, the client ignores credentials in the environment; it sends the key as `Authorization: Bearer`. Never cache a client made with someone's own key.
- Typed errors (`Anthropic.RateLimitError`, `AuthenticationError`, …): an AuthenticationError on a BYOK call means the user's key is bad, so tell them.

## Gemini (REST with `fetch`, no SDK)
- `src/lib/ai/gemini.ts` serves own keys and the test stand-in; `callGemini` uses our key only when the run is on credits. Models: `gemini-3.8-flash` (has a free tier) and `gemini-4-carbon` (Max quality, paid only). `gemini-4-argon` is deprecated.
- 503 means Google is busy, which is common on the free tier: it's asked once more, then shown as busy. On the free tier Google may use what's sent to improve its products, so the key settings, docs and privacy policy say so.

## OpenAI (`openai`, own keys only)
- Only reached through `src/lib/ai/openai.ts`; prompts and output schemas are shared with the Claude path. Responses API with `store: false`. Models: `gpt-6.2-sol`, `gpt-6.3-astra` (Max quality).
- Use `responses.create`, not `responses.parse`: parse throws on a cut-off answer before its status can be read.
- Local stand-in tests: set `ANTHROPIC_BASE_URL` and `OPENAI_BASE_URL` to a fake server.

## Stripe (`stripe`)
- The SDK pins the API version. A subscription's period end is on its items, and an invoice's subscription is at `parent.subscription_details.subscription`.
- Prices are found by lookup key, and the portal settings by `metadata.app = "glisten"`. Webhook events needed: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`, `customer.subscription.created`, `.updated`, `.deleted`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.funds_withdrawn`, `charge.dispute.closed`. Stripe's test cards `pm_card_createDispute` and `pm_card_createDisputeInquiry` make disputes; sending `winning_evidence` as the evidence wins one.
- Our checkout page: `stripe.elements()` for the card fields, `createPaymentMethod`, then `initCheckoutElementsSdk` → `loadActions` → `confirm({ paymentMethod, redirect: "if_required" })`. `confirm` throws unless the page has read `total.total.amount` from the session. The API no longer takes `payment_method_types`; use `allowed_payment_method_types`. Custom fonts for the fields must come over HTTPS with a CORS header, so a local copy shows a system font there.
- Test cards: `4242…` works, `4000 0000 0000 0002` is declined, `4000 0027 6000 3184` asks for approval. Playing `events.list` through `handleStripeEvent` stands in for the webhook on a local copy.
- Test mode only until the user says otherwise. Verify webhook signatures on the raw body. Credits are granted from `invoice.paid`, never from the redirect after checkout.

## Better Auth + Drizzle (planned)
- Use Better Auth's Drizzle adapter and organization plugin; generate its schema with the Better Auth CLI, then migrate with `drizzle-kit`.
