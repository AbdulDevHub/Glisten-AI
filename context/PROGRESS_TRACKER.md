# Progress Tracker

<!--
Purpose: the running record of where this project stands, so a new session can pick up exactly where the last one stopped.
Update it after every meaningful change: current state, in-progress work, next steps, and a dated session-log entry (newest first).
When old log entries stop being useful, fold them into "Earlier history" instead of deleting them.
-->

## Current state

- **Phase 2 merged** (PR #6) and live at https://glisten-ai-dark.vercel.app.
- **Phase 8 is two PRs.** The first, safety, is merged (PR #12) and live since 2026-12-15, with migration `0005` applied by the deploy. The second, branch `phase-8-launch`, covers looks, SEO, legal copy and opening.
- **Phase 7 (teams) merged** (PR #11), in Stripe's test mode: create a team, buy seats ($29 and 200 pooled credits each), invite by email or link, three roles, shared projects, "Move to Team", a workspace switcher, and seats added or removed mid-month at a previewed price. New tables `organization`, `member`, `invitation`, plus `organization_id` on projects and billing rows (migration `0004` applied to Neon). Pages: `/app/settings/team`, `/app/invite/[id]`. How it works: `context/ARCHITECTURE.md`.
- **Phase 6 (billing, credits, own API keys) merged** (PR #10), in Stripe's test mode: Pro ($12, 200 credits a month), 100-credit top-ups for $10, Stripe's billing portal, a credit ledger with refunds, encrypted Claude/OpenAI keys and a "Run With" setting. New tables `billing_customer`, `subscription`, `credit_grant`, `usage`, `api_key`, `user_settings` (migration `0003` applied to Neon). Pages: `/app/settings/keys`, `/app/settings/billing`. How it works: `context/ARCHITECTURE.md`.
- **Phase 5 (generator) merged** (PR #9): a prompt, a reference image or a critique ("Fix with AI") → one streamed React + Tailwind TSX file → sealed live preview (desktop, phone, full screen) → chat tweaks from any version → TSX and HTML downloads. New tables `generation`, `generation_version` (migration `0002` applied to Neon). Pages: `/app/generator`, `/app/generator/[id]`; projects and the dashboard list generations. How it works: `context/ARCHITECTURE.md`.
- **Phase 4 (critic) merged** (PR #8): screenshot upload/paste/drop or a public URL (headless Chromium captures 1440 px desktop + 390 px mobile, up to 2 screens tall) → Claude (`claude-sonnet-5-5`, Opus 5.5 for Max quality; structured output via zod, server-side refusal fallback) → score, summary and pinned issues saved to a project. Images live in a **private** Vercel Blob store and are served only through `/api/critic/image/[id]` after an ownership check. New tables `project`, `critique`, `critique_image` (migration `0001` applied to Neon). Pages: `/app/critic`, `/app/critic/[id]`, `/app/projects`, `/app/projects/[id]` (version history), dashboard lists recent critiques.
- **Access gate (user's choice):** until launch, only emails in `CRITIC_ALLOWED_EMAILS` can run the tools (on credits or their own key) or check out. Others see a Notice. Approved people need credits too: subscribe with Stripe's test card 4242 4242 4242 4242.
- **Phase 3 merged** (PR #7): self-hosted Better Auth 1.7 + Drizzle on Neon. Magic-link sign-in (link printed to the dev server console when `RESEND_API_KEY` is unset; in production it answers "not connected yet"), GitHub/Google buttons appear only when their env vars are set. Migration `drizzle/0000_*.sql` applied to Neon (tables: user, session, account, verification).
- Marketing pages moved into `src/app/(marketing)` (URLs unchanged; homepage pixel diff vs production ≤0.01%). New `/sign-in` and protected `/app` shell (dashboard, placeholder projects/critic/generator, settings). "Get Started" now points to `/sign-in`.
- The agency use-case photo is a public domain one (source in `images.ts`). The 404 and error pages (2026-12-20) are full-page screens over the star grid, without the header/footer.

## On ice (since 2026-12-22)

- **Paused by choice, not blocked.** The goal was a SaaS site to base future ones on, and the user is happy with it. The local folder was deleted; GitHub `main` holds everything except `.env.local`. The site stays live, in Stripe's test mode, for approved emails only (`OPEN_TO_EVERYONE` is unset in Vercel). "In progress" below is the launch list for whenever work resumes.
- **To restart:**
  1. Clone the repo and run `npm install`.
  2. Copy `.env.example` to `.env.local` and fill it in from the user's saved copy. The database URLs must point to `glisten_dev`, never `neondb` (the live one).
  3. If there's no saved copy, get new values from each service's dashboard. Vercel won't show the ones marked "Secret" again. Local work can use its own `BETTER_AUTH_SECRET` and `KEY_ENCRYPTION_SECRET`; leave the live ones alone, because changing them signs people out and makes saved keys unreadable.
  4. Run `npm run db:migrate` (on `glisten_dev`), then `npm run dev`.
  5. Check that the live site still works and that the Neon, Vercel, Stripe, Resend and Gemini accounts are still active, then update packages.

## In progress

- **Start here (updated 2026-12-22):** every page has the star look and is live, including sign-in (PR #24) and our own checkout (PR #25). No branch or PR is open. The public pages were checked live after the merge: 15 addresses at desktop and phone sizes, no errors.
- **The user does these first, on the live site, then reports back:**
  1. Sign in with GitHub or Google and see the sky light up.
  2. Buy something with the test card 4242 4242 4242 4242. It proves the publishable key reached the live build; "The card form couldn't load" means redeploy.
  3. Run one critique on their own Gemini key. None has ever finished: Google answered 503 each time, while generations worked.
- **Suggested order after that (the user hasn't confirmed it):** a Claude key with a spending limit (then test real runs and compare their cost with the prices), and only then `OPEN_TO_EVERYONE=true` in Vercel. Opening ends the Gemini stand-in, so without a Claude key the user's runs on credits would stop.
- **Next is launch work.** Waiting on the user: a domain (they have none yet, so email sign-in is hidden; `vercel.app` can't be verified in Resend), `OPEN_TO_EVERYONE=true` in Vercel once strangers may use their own keys, a Claude key with a spending limit, publishing the Google sign-in app, reading the legal pages and refund numbers, the business name in Stripe, and a trademark check on "Glisten". Then: real runs on Claude and OpenAI keys, retaking the app pictures that say "test run" (the label itself is now just "Gemini 3.8 Flash"), and on launch day the privacy policy, changelog, "not launched" notices and `SoftwareApplication` JSON-LD.
- **Also still to check on the live site:** a critique and a generation, "Manage billing", "Copy invite link", and the pages on a real phone. The star slider hasn't been checked in Firefox or Safari.
- **Our own checkout page (merged 2026-12-22, PR #25):** `/app/checkout`, with the Pay Card look. It needs `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (the user set it locally and in Vercel; it's added to the build, so redeploy after changing it). DM Sans in Stripe's fields is confirmed over HTTPS on the live site. **Not tested:** buying Team seats there, and a real phone. It charges in US dollars, while Stripe's hosted page can also offer the buyer's own currency.
- **For screenshots:** measure smoothness in a separate headless Chrome, since the Playwright window gets throttled in the background.
- **Launch work, still open (2026-12-20).** PRs #16 (SEO), #17 (error pages, daily limits in the docs, Vercel Web Analytics) and #18 (real homepage screenshots) are merged and live. Web Analytics is switched on in Vercel and its script loads.
  1. Branch `keep-runs-going`: generator runs carry on when the page closes, reloads or loses its connection, and Stop is its own request (see `context/ARCHITECTURE.md`). Tested on a production build with a local stand-in for Gemini, plus one real Gemini run. **Still to check on Vercel:** close the page during a run there and see it finish. The same branch fixes the crash pages (error code now shown, no serif font).
  2. Homepage pictures (PR #18): the hero, bento and showcase pictures are now real app screenshots of a made-up coffee shop, "Ember & Oak", with a separate hero picture for phones (`mobileImage`). They were made in Gemini test mode, so the hero shows "Reviewed by Gemini Flash (test run)": retake it once a Claude key exists.
     - When replacing a homepage picture, give it a new file name: the image cache keeps serving the old one under the same name.
  3. Waiting on the user: a verified Resend domain, reading the legal pages, and a Claude key before opening.
- **Phase 8, PR 1 (safety), merged on 2026-12-15 (see the session log).** The user's choices: open free use with own keys first (paid plans stay with `CRITIC_ALLOWED_EMAILS`), owners hand over or delete teams before deleting their account, Vercel Web Analytics, and real homepage screenshots.
  - **URL capture on Vercel, fixed 2026-12-15 (PR #15):** the homepage used to hit the 75 s limit. With reduced motion, two live runs had the phone page loaded after 11 to 12 s. Vercel's logs show each run's timings: search `capture steps`.
  - **Also tested live:** a homepage critique and a generation with a reference image, after the package updates. The generated card invented claims ("SOC2 Type II", "5 free reviews monthly"), so the generator's prompt now forbids them and asks for clearly marked samples. Retested on Gemini with cards, a landing page, a pricing table and testimonials.
  - **Tested on the live site (2026-12-15):** a test-mode Pro subscription (the webhook added 200 credits), one URL critique, one generation and the refunds of two failed runs, all on Gemini. Its free tier sometimes answers 503; trying again worked. BotID is checked (2026-12-15): it refuses scripts and let the user ask for a sign-in link, which arrived and worked.
  - **Vercel settings (2026-12-15):** Production has the database, auth, Stripe key and webhook secret (test mode), Resend key, key encryption, Blob and allowlist values. Without a verified domain, Resend only delivers to the Resend account's own address. Preview has no database or auth values, so nobody can sign in there. `GEMINI_API_KEY` runs the live site's credit runs until there's a Claude key or the site opens (user's choice, 2026-12-15).
  - **Database:** `.env.local` points to the separate `glisten_dev` database (empty, migrations up to `0005`). Check `select current_database()` before any migration or test: `neondb` is the live one.
  - The user skipped the Claude key for now. One real run of each kind on a Claude key is still needed before opening.
  - **For PR 2:** `docs/credits.mdx` says 100 runs a day; free accounts get 20 (`limits.ts`).
- **Still untested from phases 4 to 6:**
  1. On the live site: top-ups, the billing portal, cancelling and team seats. The first Pro payment worked.
  2. One run on a real OpenAI key, and one on a real Claude key: own-key runs have only met stand-in servers.
  3. Once `ANTHROPIC_API_KEY` exists: one upload critique, one URL critique, one generation and one Stop on Claude. Neither Claude request path has ever run for real.
- The changelog doesn't list the critic or generator yet: it only covers things open to visitors. Add both, and billing, at launch.

## Next steps

1. Done 2026-12-15: the Stripe test webhook, key and secrets are set up on the live site. The webhook "Glisten AI live site" gets the events listed in `context/LIBRARY_DOCS.md`; the account's other two webhooks belong to other projects. **User to-do:** set the business name in Stripe (the portal shows "New Business").
2. **User to-do (phase 4):** when buying API credits, add `ANTHROPIC_API_KEY` (with a Console spend limit) to `.env.local` and Vercel, and make sure `CRITIC_ALLOWED_EMAILS` is set in Vercel. The private Blob store and `GEMINI_API_KEY` are set up locally (2026-12-13). Hosted critiques on the live site stay off until the Anthropic key exists.
3. **User to-do, after this branch is deployed:** open `/sign-in` on the live site and check the redesigned page with the GitHub and Google buttons (their keys are only in Vercel, not in `.env.local`, so they were tested here with stand-in keys only).
4. **Before opening:** the privacy policy (updated 2026-12-21) says Glisten is in limited testing, takes no real payments and may run on Gemini. Update it at launch.
5. Done 2026-12-15: `RESEND_API_KEY` is in Vercel. **User to-do, before opening:** verify a domain in Resend, so links reach people other than the Resend account's owner.
6. **GitHub and Google sign-in (2026-12-20):** both apps exist (callbacks for the live site and `localhost:3000`) and their keys are in Vercel. The user signed in with both on the live site and saw their saved work. Google is in testing mode, so only listed test users get in. **At launch:** fill in its Branding page and publish it. (The Neon password that was pasted in chat on 2026-11-17 is dealt with; the user confirmed on 2026-12-15.)
7. **User to-do (from phase 2):** read the legal pages and sign off the refund numbers.
8. Phase 8 (launch polish) on a new branch after phase 7 merges. From teams, it needs: handing a team to a new owner, deleting a team (with account deletion), and a verified Resend domain, since invite emails only reach the Resend account's owner until then.
9. **Before launch (phase 8), from phase 6:**
   - Check prices against real costs: `usage` records tokens per run. Estimate: 200 credits cost $10–20 in Claude usage against a $12 plan, and tweaks cost the most per credit.
   - Use a separate database for local work. Add sales tax, and account deletion (also cancel the Stripe subscription). Disputes are handled (branch `billing-safety`, 2026-12-20), and the live site's test-mode webhook gets the three `charge.dispute.*` events. The live-mode webhook will need the full list in `context/LIBRARY_DOCS.md`.
   - Refunds are manual in Stripe. Check usage first; after refunding a subscription, cancel it, which ends its credits. A fully refunded top-up loses what's left of it.
   - Done 2026-12-20 (branch `billing-safety`): someone whose plan has ended gets a View Past Invoices button.
10. **SEO (phase 8, branch `launch-polish`, 2026-12-15):** every public page has its own title, canonical link and sharing preview (`src/lib/metadata.ts`), with a new 1200×630 share image; the homepage and blog posts have JSON-LD. At opening, add `SoftwareApplication` JSON-LD with the real prices. **User to-do, at launch:** add the site to Google Search Console and submit `/sitemap.xml`.

## Notes for the next session

- Vercel preview URLs are behind Vercel login (they return 302), so preview checks need the user signed in or a protection-bypass token. Verify against the local `next start` build instead.
- **User to-do:** delete the Prismic webhook (it now 404s on `/api/revalidate`) and any Prismic env vars in Vercel. Before launch, also check for a trademark conflict with the "Glisten" name.
- Every page under `/app` that shows user data must call `requireSession()` itself: layouts don't re-run on client navigation, and `src/proxy.ts` only checks that a cookie exists.
- Screenshots: scratchpad `shots.cjs` signs in through a real magic link by reading the dev log, so run `next dev -p 3000` (port must match `BETTER_AUTH_URL`) with output to `dev.log`; delete `phase3-*@example.com` test users afterwards.
- If a local page keeps reloading itself under `next dev`, stop the server, delete `.next/dev` and start it again.
- Working-tree files use CRLF (`core.autocrlf`). Use whole-file writes or normalize `\r\n` before scripted string replacements.

## Session log

### 2026-12-22 (Checkout page, branch `checkout-page`)

- Plans, team seats and top-ups are now bought on our own page, on the same Stripe Checkout Sessions as before, so the webhook is unchanged. Stripe's hosted page stays as the fallback.
- Tested in test mode on a local copy, with Stripe's real events played through `handleStripeEvent`: a declined card, Pro (200 credits), top-ups with and without bank approval (100 credits each), American Express, Stripe's script blocked, reduced motion, and phone size.

### 2026-12-21 (Sign-in and Gemini keys, branch `sign-in-and-gemini`)

- Email sign-in is hidden until there's a sender on our own domain. Signing in now ends with an animation, for success and for failure.
- Gemini is a third own-key provider. Tested as a stranger (`OPEN_TO_EVERYONE=true`, not on the allowlist) with a real key: a made-up key is refused, and runs cost 0 credits. The Works With Your Stack row gained Gemini and TypeScript.

### 2026-12-21 (Dropdowns, branch `dropdown-polish`)

- PR #22 merged; the live public pages load at 1440 and 390 px without errors.
- Dropdowns got the site's look instead of the browser's grey list. Works With Your Stack no longer shows a hard line while its background loads (its blur placeholder is gone).

### 2026-12-21 (Critic, branch `dashboard-redesign`)

- The Critic page and a single critique are redesigned (see `context/UI_RULES.md`). A critique opened while it's running now appears by itself when it's done.
- PR #21 is merged. The user wants more app pages finished before the next PR. The Generator, its workspace, Projects, the single project page, Settings and the team invite followed the same day, so every page has the new look.

### 2026-12-21 (dashboard, branch `dashboard-redesign`)

- The public pages are PR #21. The dashboard is redesigned on its own branch, built on that one; sign-in already had its observatory, so it stays.
- Still in the old look: critic, generator, projects, settings (account, team, keys, billing) and the invite page.
- To sign in locally without sending an email, `RESEND_API_KEY` has to be missing in the dev server; a blank value from the shell is overridden by `.env.local`.

### 2026-12-21 (the other public pages, branch `homepage-opus-5-6`)

- First built around a balloon flight; the user found that too much, since Glisten suggests stars, so every balloon became a star, a constellation or (on the homepage's sample page) Saturn. At the user's request, Works With Your Stack came back and the gold key band moved below the audiences. New `Sky` and `SkyHeader` give features, use cases, blog, contact, pricing and the changelog their own hour of sky over the same hills.
- Rebuilt: the six checks on `/features` (pieces of the coffee shop page, fixed on hover or on scroll), the `/use-cases` opening (three constellations) and the top of each use case. About, legal and the error pages changed only lightly.
- The menu now leaves on scroll down and comes back on scroll up, on every public page.
- Removed as unused: `PageHeader`, `Highlight`, `src/slices/` and the `glass-container` styles.

### 2026-12-21 (homepage, branch `homepage-opus-5-6`)

- The user asked for a second homepage right after the orbit one, to see what Opus 5.6 makes. The orbit version is still on `site-redesign`; the user has not chosen between them yet.
- Replaced the orbit, use-case cards and stack logos. Checked at five widths, with the keyboard, by dragging and with reduced motion.

### 2026-12-15 (phase 8, safety)

- Tested on the test database, Stripe's test mode and real image storage, with a stand-in AI server. Test accounts, images and customers were deleted.
- Deletions as owner, admin, member, outsider and signed out; during a run; with a plan; late Stripe events afterwards; hand-over. With image storage broken, a deletion fails without losing anything and works on the next try.
- Limits hold with runs sent at the same time (3 at once, 20 runs and 3 websites a day, the shared totals, 50 saved). With the switch off, only approved emails get in, and others can still see and delete their work.
- Sign-in limits (production build): the sixth link from one visitor and the eleventh to one address are refused; other people aren't locked out.
- Capture: pop-ups are dismissed, a frozen page stops after 75 s, a page that can't be shrunk gets a clear message. Upload shrinking works up to a 17 MB image.
- Fixed: deleting a generation or project with an unstarted version kept its credits held for 6 minutes, which blocked deleting the team. Confirm questions now start on Cancel, so pressing Enter twice can't delete anything, and Cancel returns focus.
- reviewer-agent: no problems in the fix. Accepted: a run started in the same moment its generation is deleted still finishes, and is charged.
- Test recipe: start the site with `node node_modules/next/dist/bin/next dev` (the shell wrapper turns `npx next dev` into a build), and point `ANTHROPIC_BASE_URL` at a local stand-in. Awkward capture pages must come from a server that sends `text/html`.

### 2026-12-13 (phase 7)

- User's choices: the owner buys seats first, adding a seat mid-month is paid now for a share of credits now, owners can buy top-ups, and a team whose plan ended is read-only.
- Found in Stripe's test mode: after removing seats with no proration, adding them back makes Stripe credit the unused ones, because it compares with what was last billed. `priceSeats` in `seats.ts` treats that as free and skips the invoice.
- Also checked there: part-month price, declined card and bank approval (the change stays pending), paying the pending invoice later, voiding it, and renewal at the new number of seats.
- Signed out, every Better Auth team URL gives 404 and all our routes give 401.
- reviewer-agent: no access or money holes. Fixed: no limit on waiting for a database connection, an unpaid seat invoice left open after an error, and prices previewed before a renewal. Accepted: seats bought just before a renewal get no credits if Stripe's event arrives after the renewal's.
- Tested with five accounts (owner, admin, member, invited but not on the allowlist, outsider): pages, images and routes open only for the right people, and a removed person loses access at once. Two people going for the last seat, two members spending the last credits, refunds to the shared pool, and expired, cancelled, declined and wrong-person invites all behave.
- Tested through the screens in Stripe's test mode: buy 3 seats, add and remove seats, double click, declined card, bank approval, top-up, plan end (read-only), subscribe again, Pro next to a team, renewal and failed renewal (test clock), and 178 repeated events that changed nothing.
- Two people in one generation on Gemini: a teammate's page never starts your version. Gemini's free tier answered 503 several times; those runs were refunded. The last critique and the third version failed that way, so finished critiques in a team were only seen with the stand-in AI server.
- Signed in as the owner, the 22 Better Auth team URLs still give 404. Screens checked at 1440 and 390. Fixed: author names squeezed the lists on phones, and the invite message pointed the wrong way.
- Test accounts, teams, images and Stripe customers were deleted.

### 2026-12-13 (phase 6)

- User's choices: allowlist stays until launch (own-key runs too), stopped runs are charged once code has appeared, top-ups are 100 credits for $10, OpenAI is built now and tested against a stand-in.
- Checked against the database: ten runs at once with credits for two start only two; double settling, crashed runs, expired and live-mode credits, the 3-at-once and 100-a-day limits.
- Checked in Stripe's test mode: declined card, subscribe, second subscription refused, top-up, full refund, cancel in the portal, plan end, resubscribe, renewal and failed renewal (test clock). Events were sent newest first, then 50 repeats changed nothing; unsigned, forged, edited and old events got 400.
- Test recipe without the Stripe CLI: poll `stripe.events.list`, sign each event with `webhooks.generateTestHeaderString` and post it to the local webhook with a throwaway `STRIPE_WEBHOOK_SECRET`. Checkout's card form is in an iframe (`#payment-numberInput`).
- reviewer-agent: no blockers. Fixed: long Stripe timeouts while holding the user's lock, a vague portal error, silent events for unknown customers. Accepted: two checkouts opened in the same instant could both go through.
- Test accounts, rows, images and Stripe customers were deleted.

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
