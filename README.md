# 💫 Glisten AI: A Dark, Modern Animated Website

[<img src=".github/readme-header.webp" alt="Glisten AI home page: a dark hero section with a glowing product preview" width="100%">](https://glisten-ai-dark.vercel.app/)

[<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/live-site.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=ri:LuGlobe"><img src="https://shieldcn.dev/badge/live-site.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=ri:LuGlobe" alt="Live Site"></picture>](https://glisten-ai-dark.vercel.app/)
<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/framework-Next.js%2016.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=nextdotjs"><img src="https://shieldcn.dev/badge/framework-Next.js%2016.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=nextdotjs" alt="Next.js 16"></picture>
[<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/license-MIT.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=ri:LuScale"><img src="https://shieldcn.dev/badge/license-MIT.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=ri:LuScale" alt="License: MIT"></picture>](LICENSE)

---

## 🧭 Project Overview

Glisten AI started as a design exercise: a polished, animated landing page for an imaginary AI product. It's now being turned into a real product for designers and front-end developers. You'll be able to give it a screenshot or a website link and get an AI design review that pins problems right onto the image (misaligned spacing, weak contrast, confusing hierarchy) along with a score and concrete fixes. It can also generate React + Tailwind components from a description, a sketch or one of those reviews, and show them in a live preview you can keep refining by chatting.

Anyone can use it for free with their own Claude or OpenAI API key, or subscribe to a paid plan that includes hosted AI credits. The work is happening in phases. The site's content lives in the codebase (`src/content/`) instead of a CMS, and the full marketing site is up: features, pricing, docs, a blog with an RSS feed, a changelog, about and contact pages, and the terms, privacy and refund policies. The copy is honest about where things stand: the app itself isn't live yet, and the use cases are labelled as examples. Accounts are in place: you can sign in with a one-time email link (GitHub and Google sign-in switch on once they're configured) and reach a private dashboard. The design critic works: drop in a screenshot or a page link and Claude returns a score, a summary and numbered pins on the image, each with a fix, saved to a project so you can compare versions. The generator works too: describe a component, attach a reference image, or press "Fix with AI" on a critique, and it writes one React and Tailwind file while you watch. The result runs in a sealed live preview, you can ask for changes in chat and go back to any version, and you can download it as TSX or HTML. Billing is built too, in Stripe's test mode: you can subscribe to Pro, buy extra credits, see what each run cost, or add your own Claude or OpenAI key and run without credits. A run takes its credits first and gives them back if it fails. Until launch, only approved accounts can run the tools or check out, and no real money moves. Team workspaces are in as well: create a team, choose how many seats to pay for, invite people by email, and share projects and one pool of credits. You can delete anything you made, hand a team to someone else, or delete your whole account, and daily limits keep free use fair. The last step is launch polish.

---

## 🚀 Development

1. Clone the repository
2. Install the dependencies with `npm install`
3. Start the development server with `npm run dev`
4. Edit site copy and images in `src/content/` (no CMS needed)

### Tech Stack

- **Next.js**: The leading React framework that enables features such as server-side rendering and generating static websites.
- **GSAP**: A robust JavaScript animation library. This project uses GSAP to add wonderful animations to the site, both on page load and on scroll.
- **Tailwind CSS**: A utility-first CSS framework. This project uses Tailwind CSS for styling.
- **Claude Code**: Used as the AI coding assistant.

---

## 🤝 Contributing

While this is a personal group project, we are open to collaboration. If you have suggestions for improvements, please open an issue.

---

## 📄 License

Glisten AI is released under the [MIT License](LICENSE).
