# 💫 Glisten AI: AI Design Critic & React UI Generator

[<img src=".github/readme-header.webp" alt="Glisten AI home page: an AI design critique of a coffee shop website, with a score of 83 and numbered issues" width="100%">](https://glisten-ai-dark.vercel.app/)

[<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/live-site.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=ri:LuGlobe"><img src="https://shieldcn.dev/badge/live-site.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=ri:LuGlobe" alt="Live Site"></picture>](https://glisten-ai-dark.vercel.app/)
<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/framework-Next.js%2016.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=nextdotjs"><img src="https://shieldcn.dev/badge/framework-Next.js%2016.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=nextdotjs" alt="Next.js 16"></picture>
[<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/license-MIT.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=ri:LuScale"><img src="https://shieldcn.dev/badge/license-MIT.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=ri:LuScale" alt="License: MIT"></picture>](LICENSE)

---

## 🧭 Project Overview

Glisten AI reviews a design the way a senior designer would, then writes the code to fix it. Give it a screenshot or a website link and it returns an AI design critique: a score, a summary and numbered pins on the image, each with a concrete fix. Its UI generator turns a description, a reference image or one of those critiques into a React and Tailwind CSS component, with a live preview you can keep refining by chatting.

It's for designers, front-end developers and small teams who want a second opinion before they ship. It began as a design exercise, a dark animated landing page for an imaginary AI product, and grew into the real thing.

> **Status:** the website is live, and so are accounts. The AI tools, plans and teams are built and being tested, and are limited to approved accounts until launch. Payments run in Stripe's test mode, so no real money moves.

**Contents** | <a href="#-features"><kbd>✨ Features</kbd></a> <a href="#-screenshots"><kbd>📸 Screenshots</kbd></a> <a href="#️-how-it-works"><kbd>⚙️ How It Works</kbd></a> <a href="#-development"><kbd>🚀 Development</kbd></a> <a href="#-project-structure"><kbd>📁 Structure</kbd></a>

---

## ✨ Features

- **AI design critique:** upload a UI screenshot or enter a URL, and get a score with issues pinned to the image, sorted by severity.
- **Desktop and mobile review:** a website link is captured and reviewed at both sizes.
- **React + Tailwind UI generator:** describe a component, add a reference image, or press "Fix with AI" on a critique.
- **Live preview and chat edits:** generated code runs in a sandboxed preview. Ask for changes, go back to any version, and export TSX or HTML.
- **Bring your own key (BYOK):** run on your own Claude or OpenAI API key for free, or use hosted credits.
- **Team workspaces:** shared projects, invites, roles and one pool of credits, billed per seat.
- **Private by default:** saved keys are encrypted, critique images are private, and you can delete your work or your whole account.

---

## 📸 Screenshots

| Design Critique                                                                                                | Generated Code                                                                                                    |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| <img src="public/images/bento-pinned.png" alt="AI design critique with numbered pins on a website screenshot"> | <img src="public/images/showcase-code.png" alt="React and Tailwind CSS code written by the Glisten AI generator"> |

---

## ⚙️ How It Works

1. **Capture:** a screenshot is uploaded, or a headless browser opens the link and takes desktop and phone pictures.
2. **Critique:** the AI model returns structured feedback, which is saved to a project so you can compare versions.
3. **Generate:** code streams in as it's written, compiles in the browser and runs in an isolated frame, never on the server.
4. **Credits:** a run takes its credits first and gives them back if it fails.

---

## 🚀 Development

You need Node.js 22 or newer.

1. Clone the repository
2. Install the dependencies with `npm install`
3. Copy `.env.example` to `.env.local` and fill in the services you want to use
4. Start the development server with `npm run dev`

The marketing pages run without any keys. Signing in needs a Postgres database (then `npm run db:migrate`), and the AI tools also need an AI key and image storage.

| Command                | What It Does                              |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | Starts the development server             |
| `npm test`             | Runs the unit tests                       |
| `npm run verify`       | Runs lint, type checks, tests and a build |
| `npm run stripe:setup` | Creates the test-mode prices in Stripe    |

Site copy and images live in `src/content/`, so no CMS is needed.

### Tech Stack

- **Next.js 16** (App Router), **React** and **TypeScript**
- **Tailwind CSS** for styling and **GSAP** for the animations
- **Claude** and **OpenAI** APIs for critiques and code generation
- **Better Auth** for email links, GitHub and Google sign-in
- **Drizzle ORM** on **Neon Postgres**, with images in **Vercel Blob**
- **Stripe** for subscriptions, credits and team seats
- **MDX** for the docs, blog and legal pages
- **Claude Code** as the AI coding assistant

---

## 📁 Project Structure

```text
src/
  app/          Pages and API routes: (marketing), (auth) and (app)
  components/   Shared UI for the site, critic, generator, billing and teams
  content/      Site copy, docs, blog posts and legal pages
  lib/          Critic, generator, billing, keys, database and sign-in code
  slices/       Homepage sections and their GSAP animations
context/        Architecture, build plan and progress notes
drizzle/        Database migrations
```

---

## 🤝 Contributing

This is a personal project, but suggestions are welcome. If you find a bug or have an idea, please open an issue.

---

## 📄 License

Glisten AI is released under the [MIT License](LICENSE).
