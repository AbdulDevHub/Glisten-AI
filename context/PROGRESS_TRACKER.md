# Progress Tracker

<!--
Purpose: the running record of where this project stands, so a new session can pick up exactly where the last one stopped.
Update it after every meaningful change: current state, in-progress work, next steps, and a dated session-log entry (newest first).
When old log entries stop being useful, fold them into "Earlier history" instead of deleting them.
-->

## Current state

- **Phase 2 merged** (PR #6) and live at https://glisten-ai-dark.vercel.app.
- **Phase 5 (generator) built** on branch `phase-5-generator`: a prompt, a reference image or a critique ("Fix with AI") → one streamed React + Tailwind TSX file → sealed live preview (desktop, phone, full screen) → chat tweaks from any version → TSX and HTML downloads. New tables `generation`, `generation_version` (migration `0002` applied to Neon). Pages: `/app/generator`, `/app/generator/[id]`; projects and the dashboard list generations. How it works: `context/ARCHITECTURE.md`.
- **Phase 4 (critic) merged** (PR #8): screenshot upload/paste/drop or a public URL (headless Chromium captures 1440 px desktop + 390 px mobile, up to 2 screens tall) → Claude (`claude-sonnet-5-5`, Opus 5.5 for Max quality; structured output via zod, server-side refusal fallback) → score, summary and pinned issues saved to a project. Images live in a **private** Vercel Blob store and are served only through `/api/critic/image/[id]` after an ownership check. New tables `project`, `critique`, `critique_image` (migration `0001` applied to Neon). Pages: `/app/critic`, `/app/critic/[id]`, `/app/projects`, `/app/projects/[id]` (version history), dashboard lists recent critiques.
- **Access gate (user's choice):** only emails in `CRITIC_ALLOWED_EMAILS` can use the critic or the generator; no credit ledger until phase 6 (billing). Others see a Notice.
- **Phase 3 merged** (PR #7): self-hosted Better Auth 1.7 + Drizzle on Neon. Magic-link sign-in (link printed to the dev server console when `RESEND_API_KEY` is unset; in production it answers "not connected yet"), GitHub/Google buttons appear only when their env vars are set. Migration `drizzle/0000_*.sql` applied to Neon (tables: user, session, account, verification).
- Marketing pages moved into `src/app/(marketing)` (URLs unchanged; homepage pixel diff vs production ≤0.01%). New `/sign-in` and protected `/app` shell (dashboard, placeholder projects/critic/generator, settings). "Get Started" now points to `/sign-in`.
- Still placeholder: hero/bento/showcase images and the agency use-case image (phase 8). The 404 page now has no header/footer since the root layout lost the site chrome (phase 8 adds error pages).

## In progress

- **Phase 5 tested end to end on 2026-12-13 with Gemini (free tier).** Remaining:
  1. User merges the phase 5 PR.
  2. Once `ANTHROPIC_API_KEY` exists: one upload critique, one URL critique, one generation and one Stop on Claude. Neither Claude request path has ever run for real, and cancelling on Vercel (`supportsCancellation`) is untested until then.
- The changelog doesn't list the critic or generator yet: it only covers things open to visitors. Add both when billing opens them.
- Open review findings, accepted for now (owner-only access): DNS rebinding can still beat `assertPublicUrl`, since Chromium re-resolves the host. Upload width/height and MIME type are trusted from the browser. A failed run leaves its blobs behind. There are no unit tests for `isPrivateAddress` yet.

## Next steps

1. **User to-do (phase 4):** when buying API credits, add `ANTHROPIC_API_KEY` (with a Console spend limit) to `.env.local` and Vercel, and make sure `CRITIC_ALLOWED_EMAILS` is set in Vercel. The private Blob store and `GEMINI_API_KEY` are set up locally (2026-12-13). Hosted critiques on the live site stay off until the Anthropic key exists.
2. **User to-do:** add `RESEND_API_KEY` in Vercel for production magic links (`onboarding@resend.dev` only delivers to the Resend account owner until a domain is verified). The 4 auth/DB vars were added on 2026-11-19.
3. **User to-do:** create GitHub and Google OAuth apps (callbacks `<site>/api/auth/callback/github` and `/google`) and add their IDs/secrets locally and in Vercel. Reset the Neon password (it was pasted in chat on 2026-11-17).
4. **User to-do (from phase 2):** read the legal pages and sign off the refund numbers.
5. Phase 6 (billing, credits, own API keys) on a new branch after phase 5 merges. It must add the credit ledger (debit before the call, refund on failure) and replace the email allowlist. Debit generations in `claimVersion`'s step, and decide what a stopped version costs.
6. **SEO, at launch (phase 8; parked 2026-12-12 while the site is a work in progress):** the live homepage has no canonical link, `og:image` or JSON-LD, and its title is only "Glisten.AI". `robots.txt` and the sitemap already work. Fix those first, then **user to-do:** add the site to Google Search Console and submit `/sitemap.xml`.

## Notes for the next session

- Vercel preview URLs are behind Vercel login (they return 302), so preview checks need the user signed in or a protection-bypass token. Verify against the local `next start` build instead.
- **User to-do:** delete the Prismic webhook (it now 404s on `/api/revalidate`) and any Prismic env vars in Vercel. Before launch, also check for a trademark conflict with the "Glisten" name.
- Every page under `/app` that shows user data must call `requireSession()` itself: layouts don't re-run on client navigation, and `src/proxy.ts` only checks that a cookie exists.
- Screenshots: scratchpad `shots.cjs` signs in through a real magic link by reading the dev log, so run `next dev -p 3000` (port must match `BETTER_AUTH_URL`) with output to `dev.log`; delete `phase3-*@example.com` test users afterwards.
- Working-tree files use CRLF (`core.autocrlf`). Use whole-file writes or normalize `\r\n` before scripted string replacements.

## Session log

### 2026-12-13 (phase 5)

- Moved the AI plumbing shared by both tools into `src/lib/ai/`, image uploads into `src/lib/critic/upload.ts` and `src/lib/prepare-image.ts`, and project lookup into `src/lib/projects.ts`. The critic still passes a real run.
- Browser tests on Gemini: text prompt, tweak, tweak from an older version, reference image, Fix with AI, Stop, failed start, instant retry, leaving the page, TSX and HTML downloads, and three kinds of broken code. Other user 404, signed out 401, not on the allowlist 403. Hostile code in the preview couldn't read cookies or storage, reach the app, use the network or navigate.
- reviewer-agent findings fixed: a failed start locked the chat, a retry right after Stop was rejected, and a database error while saving left the response open.
- Fixed: the projects list overflowed phones on long names (`grid-cols-1`).
- Screenshots: `fullPage: true` blanks sandboxed iframes in headless Chrome; take viewport screenshots of the workspace. Test accounts, rows and images were deleted.

### 2026-12-13

- Added a dev-only Gemini stand-in (`gemini-3.8-flash`, free tier) so the critic can be tested before the user buys Anthropic credits.
- End-to-end run on `next dev -p 3000`: sign-in works (the `Invalid origin` blocker is gone), upload and URL critiques both finish, pins land on the right elements, and another user gets 404 (signed out: 401) for images. Screenshots of `/app`, critic, results, projects at 1440/390.
- Fixed: `CritiqueList` overflowed phones by 96 px on long URLs (implicit grid column; now `grid-cols-1`), and a stray "·" after "Version N". Critic headings use Title Case.
- PR #8 opened. Its first Vercel preview failed (`invalid_max_duration`: 300 s needs Fluid compute on Hobby); fixed with `vercel.json`.
- Test recipe: start dev with `RESEND_API_KEY="" CRITIC_ALLOWED_EMAILS="<test emails>"` so links print to the log and test accounts pass the gate. Wait for `img.decode()` before screenshots. Test users, critiques and blobs were deleted.

### 2026-11-19

- Phase 3 confirmed merged (PR #7); user added the 4 auth/DB env vars in Vercel.
- Phase 4: user chose headless Chromium for URL capture (`@sparticuz/chromium` on Vercel, local Chrome/Edge in dev; `outputFileTracingIncludes` ships its binary with `/api/critic`) and an email allowlist with no credits until phase 6. URL guard blocks non-http(s), localhost and private IPs (DNS-resolved). Local capture of the live site: ~20 s for both widths.
- reviewer-agent found SSRF holes, now fixed and tested: IPv4-mapped IPv6 (`[::ffff:7f00:1]`) is checked with `net.BlockList`, and request interception runs `assertPublicUrl` on every request (redirects, subresources). Also fixed: the Anthropic client times out at 150 s with 1 retry, `running` rows older than 6 minutes read as failed, captures over 3.5 MB switch to JPEG, and the upload cap is 3.6 MB. Capture is now ~9 s. Standalone capture test: run `node --conditions=react-server --experimental-strip-types <script.mts>` importing `src/lib/critic/capture.ts` by file URL. `example.com` doesn't resolve on this machine's DNS, so test with another host.
- Typecheck, lint and build pass. Migration `0001` is applied to Neon. `CRITIC_ALLOWED_EMAILS` is set in `.env.local`; `ANTHROPIC_API_KEY` and `BLOB_READ_WRITE_TOKEN` are not set yet.

### 2026-11-17

- Committed `.env.example` + Verify/Verify-full split; opened and merged phase 2 (PR #6); production pages checked (200, `/case-study/*` 308).
- Phase 3: user chose self-hosted Better Auth over Neon Managed Auth. Wrote the Better Auth schema by hand (the `@better-auth/cli` on npm was 1.4, stale vs 1.7) and checked it against Better Auth's `getAuthTables`. Curl-tested the full flow (redirects, magic link, sign-out, reused token, stale cookie, `next=//evil.com`). Playwright at 1440/390: no overflow, no console errors; fixed a clipped logo and the mobile app nav (now wraps). reviewer-agent: no blockers; documented env vars and made the DB client warn instead of throw when unset.

### 2026-11-08

- Phase 2: chose `@next/mdx` (+ `remark-gfm` as a string plugin for Turbopack) with typed TS registries for metadata instead of frontmatter. Built all marketing pages, rewrote homepage copy, swapped fake case studies/integrations for honest ones (use-case images cropped from `Prismic-Course-Images/`). Removed the unearned "Most popular" pricing badge. `npm run verify` passes; screenshots at 1440/390 of 13 pages: all 200, no horizontal overflow, no console errors. Screenshot script: scratchpad `shots.cjs` (Playwright from the global `@playwright/cli`, headless shell 1248 via `executablePath`; set `MSYS_NO_PATHCONV=1` in Git Bash).

### 2026-11-06

- Grilled the user on scope. Decisions: full SaaS (AI design critic + UI generator); drop Prismic; Better Auth + Neon/Drizzle + Vercel Blob + Resend; real Stripe in test mode until launch; free BYOK (Claude/OpenAI), Pro $12 = 200 credits, Team $29/seat; no free hosted tier; honest copy; keep the "Glisten AI" name and vercel.app domain for now; phased PRs.
- Clarified for the user: hosted AI usage runs on a separate Anthropic API key and balance, never their Claude subscription limits.
- Added AGENTS.md and the `context/` files.
- Phase 1 done: Prismic removed, content moved to `src/content/`, Next 16/React 19, ESLint flat config, `images.qualities` [75, 90, 100], `npm run verify` script. Fixed the hero reduced-motion selector (the hero used to stay invisible). Pixel diff against the old live site was ≤0.04%. PR #5 merged; production deploy verified (all pages 200, images served locally).
- Full approved plan: `~/.claude/plans/this-project-was-just-joyful-aurora.md`.
