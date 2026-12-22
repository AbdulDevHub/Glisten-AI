# AGENTS.md

<!--
Purpose: terse, machine-facing instructions for AI coding agents working in this repo.
Read this first, then README.md (plain-language overview) and context/ (progress, plan, architecture, UI, library rules).
Maintenance: after any meaningful change to this project, update this file, `context/PROGRESS_TRACKER.md`,
and the "Project Overview" section of `README.md` to reflect the current state — do this proactively, without being asked.
-->

## Project overview

Glisten AI: a dark, animated Next.js marketing site that is becoming a paid SaaS (AI design critic + React/Tailwind UI generator). It is being built in 8 phased PRs (see `context/BUILD_PLAN.md`).

## Tech stack

Next.js App Router (TypeScript, `src/` dir, `@/*` → `src/*`) · Tailwind CSS 3.4 + `@tailwindcss/typography` · GSAP + `@gsap/react` · react-icons · clsx · MDX via `@next/mdx` + `remark-gfm` (plugins as strings for Turbopack). Email (contact form, magic links) goes through Resend's HTTP API with `fetch` (no SDK; `src/lib/email.ts`). Auth: self-hosted Better Auth 1.7 (magic link; GitHub/Google switch on when their env vars exist) with Drizzle on Neon Postgres (`drizzle-orm/neon-serverless` Pool over `DATABASE_URL_POOLED`; drizzle-kit migrates over `DATABASE_URL`).
Critic (phase 4, `src/lib/critic/`): `@anthropic-ai/sdk` (`beta.messages.parse` + zod output schema), private Vercel Blob (`@vercel/blob`) for images, `puppeteer-core` + `@sparticuz/chromium` for URL capture (local Chrome/Edge in dev).
Generator (phase 5, `src/lib/generator/`): streamed TSX, compiled in the browser with `sucrase` and run in a sandboxed iframe. Both tools share `src/lib/ai/`.
Billing (phase 6, `src/lib/billing/`, `src/lib/keys/`): `stripe` (Checkout, portal, webhook), `@stripe/stripe-js` on our checkout page (`src/components/checkout/`, `/app/checkout`), and people's own Claude, OpenAI or Gemini keys (`openai` is used only for those; Gemini goes through `fetch`). The providers are listed once, in `src/lib/ai/providers.ts`.
Teams (phase 7, `src/lib/workspaces.ts`, `src/lib/teams.ts`): Better Auth's `organization` plugin, with seats billed through Stripe. Vercel Web Analytics (`@vercel/analytics`, cookie-free) sits in the root layout. No CMS (Prismic was removed in phase 1).

## Commands

- Install: `npm install`
- Dev: `npm run dev` · Build: `npm run build` · Lint: `npm run lint` (ESLint flat config) · Types: `npm run typecheck` · Format: `npm run format`
- Database: `npm run db:generate` (SQL from `src/lib/db/schema.ts` into `drizzle/`) · `npm run db:migrate` (apply to Neon) · `npm run db:studio`. drizzle-kit reads `.env.local` itself.
- Local work uses a separate test database. Never run `db:migrate` against the live one: production deploys do that (`scripts/migrate-on-deploy.mjs`), so each migration must also work with the code that is already live.
- Stripe: `npm run stripe:setup` creates the test-mode prices and portal settings (safe to re-run; refuses live keys). Run it after changing a price in `src/lib/billing/costs.ts`.
- Test: `npm test` (Node's built-in runner on `src/**/*.test.ts`; tested files use relative `.ts` imports, not `@/`)
- Verify: npm run typecheck
- Verify-full: npm run verify
- Verify is the fast check the stop hook runs; Verify-full (lint + typecheck + tests + build, minutes) runs before a commit or push.

## Conventions & constraints

- The homepage (redesigned 2026-12-21) is `src/components/home/`; its copy is in `src/content/home.tsx`. `Teardown.tsx` moves the camera by tweening the CSS variables of `.sample-*` in `globals.css`, and the classes in `flaws` must be the ones `SamplePage.tsx` really uses. Visually check it after touching shared components.
- Stay on Tailwind 3.x (v4 would shift the design). Class order comes from `prettier-plugin-tailwindcss`.
- GSAP animations: `"use client"` components, `useGSAP` with `{ scope: container }`, and always respect `usePrefersReducedMotion`.
- Content lives in the repo (typed TS in `src/content/`, MDX for long-form). No CMS. MDX collections (docs, blog, legal) keep metadata in a typed registry (`docs.ts`, `blog.ts`, `legal.ts`) and the body in `src/content/<collection>/<slug>.mdx`; add both when adding a page. A blog post also needs a `cover` constellation, drawn in `src/components/blog/PostCover.tsx`; a guide needs a `map` place for its star and a picture in `src/components/docs/GuideCards.tsx`, and its title comes from `docs.ts`, so its MDX has no `#` heading. Keep `##` headings plain text, since the contents lists link to them. Figures for either go in `src/components/articles/`.
- The product isn't launched: pages describing planned features show `<Notice />`, and use cases are labelled as examples, not customer stories.
- Public pages get their metadata from `pageMetadata()` (`src/lib/metadata.ts`): title without the site name, description and path. Add new pages to `src/app/sitemap.ts`. On the homepage, keep `<JsonLd>` last: `Bounded` spaces the first section with `first:`.
- Copy must be honest: no fake customer logos, endorsements or integrations we don't support.
- AI calls: hosted runs use `claude-sonnet-5-5`; "Max quality" uses `claude-opus-5-5`. `canUseTools` gates both tools and own keys (everyone once `OPEN_TO_EVERYONE=true`); `canBuy` gates checkout and creating teams (`CRITIC_ALLOWED_EMAILS` only).
- **Every AI run is paid for first.** Get the provider, key and model from `resolveRunner`, call `holdCredits` before storing an image or calling the AI (the generator holds when a version is queued, and `takeHold` continues it), and `settleUsage` (`kept` or `refunded`) at every ending. Own-key runs go through the same calls at 0 credits, for the limits and usage records. Never fall back between someone's key and ours.
- **Who may see what:** filter by `inWorkspace` (lists) or `canOpen` (one item) from `src/lib/workspaces.ts`, never by `userId` alone. Don't trust the open workspace for changes: send the `teamId` and check it with `workspaceFrom` or `billingWorkspaceFrom` (`src/lib/api.ts`).
- **Team changes go through `src/lib/teams.ts`.** Better Auth's own team URLs stay off (`disabledPaths`), because they skip the seat and payment rules. Anything that adds a person counts seats under `lockAccount`.
- **Deletions go through `src/lib/deletion.ts`**: Stripe first, then images, then rows, so a failed one can be tried again. A new table needs a decision there about what happens when its owner leaves.
- Run limits live in `src/lib/billing/limits.ts` and are checked in `holdCredits`. A path that calls `isBot()` must also be listed in `src/instrumentation-client.ts`, or everyone is refused on Vercel.
- Billing functions take an `Account` (a person or a team). Lock the person before the team.
- Our checkout page pays a Stripe Checkout Session (`ui_mode: "elements"`), so the webhook doesn't care which page was used. Card number, expiry and code stay in Stripe's own fields: never replace them with our inputs. Import `loadStripe` from `@stripe/stripe-js/pure`, or Stripe's script loads on every page.
- Credits are granted only in `src/lib/billing/webhook.ts`, never from the checkout return page. Its handlers re-read the object from Stripe under `lockAccount`, so late or repeated events are harmless; keep it that way. Billing rows carry `livemode`, so test credits can't be spent on a live key.
- Own keys are encrypted with `KEY_ENCRYPTION_SECRET`. Never log them, return them to the browser, or log OpenAI's or Google's error messages (they can quote part of a key or describe someone's project). Changing the secret makes saved keys unreadable.
- `vercel.json` sets `"fluid": true`: without Fluid compute the Hobby plan caps functions at 60 s and the deploy fails, because `/api/critic` and `/api/generator/[id]/run` need `maxDuration = 300`.
- **Generated code is untrusted.** Run it only in `PreviewFrame` (`sandbox="allow-scripts"`, never `allow-same-origin`), never in the app page or on the server. Keep the `frame-src` header in `next.config.ts`: only Stripe and Vercel are allowed, and anything else that needs an embed must be added there by name.
- AI test mode: with `GEMINI_API_KEY` set, and `ANTHROPIC_API_KEY` and `OPEN_TO_EVERYONE` empty, credit runs use Gemini's free tier, locally and on the live site (`geminiStandsIn` in `src/lib/ai/models.ts`). Never let it run once the site is open: Google may use free-tier input to improve its products.
- Critique images are private blobs: serve them only through `/api/critic/image/[id]` (ownership check), never as raw blob URLs. URL capture must go through `captureUrl`, whose browser only reaches the network through `capture-proxy.ts`.
- Work on feature branches with one PR per phase; commits use the gitmoji-commit style.
- Route groups: `(marketing)` (Header/Footer layout), `(auth)` (sign-in card), `(app)/app` (signed-in shell). `src/proxy.ts` only checks for a session cookie; every signed-in page must still call `requireSession()` from `src/lib/session.ts`.
- Sign-in redirects only go through `safeNextPath` (`src/lib/auth-providers.ts`), which allows `/app` paths only. Providers return to `/sign-in?done=1&next=…`, which shows the welcome and then opens `next`; failures return with `?error=`.
- Email sign-in is offered only when `canEmailAnyone()` (`src/lib/email.ts`): a sender on our own domain. Without one, Resend reaches only its account's owner, so the page leads with GitHub and Google.
- `overrides` in `package.json` lift three old packages to fixed versions (security alerts). Remove each one once `@vercel/blob`, `@tailwindcss/typography` or `drizzle-kit` brings the fixed version itself.

## Boundaries

- Never commit secrets; `.env*.local` is gitignored, so document new vars in `.env.example`.
- Stripe stays in test mode until the user explicitly says to go live.
- `Prismic-Course-Images/` holds original course assets: reuse them, don't delete them.

## Where to look for more

- `README.md`: plain-language project overview.
- `context/PROGRESS_TRACKER.md`: current state, next steps, session log.
- `context/BUILD_PLAN.md`, `context/ARCHITECTURE.md`, `context/LIBRARY_DOCS.md`, `context/UI_RULES.md`, `context/UI_TOKENS.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
