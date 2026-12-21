# UI Rules

<!--
Purpose: layout, composition and accessibility rules that keep new pages and the app consistent with the existing homepage design.
Follow these for every new page or component. Add a rule when a recurring UI decision is made.
-->

- **Homepage is frozen design.** Change only data and copy in `src/slices/*`; never restyle them.
- New pages reuse the homepage building blocks: `Bounded` for section width/padding (`max-w-6xl`, centered column), `ButtonLink` for CTAs, the `glass-container` class for framed media, `StarGrid` only in hero-style headers.
- Section headings: `text-balance text-center text-5xl font-medium md:text-7xl`. Supporting copy: `mx-auto mt-6 max-w-md text-balance text-center text-slate-300`.
- Emphasis inside headings uses the gold gradient text (`bg-gradient-to-b from-yellow-100 to-yellow-500 bg-clip-text text-transparent`), used sparingly.
- Long-form text (docs, blog, legal) uses `prose prose-invert prose-lg prose-slate`.
- The signed-in app (`/app`) uses the same palette and font, with denser layouts: a sidebar plus content, `slate` borders at 20% opacity, no StarGrid.
- Mobile first: everything must work at 360px with no horizontal scroll. The nav collapses to the slide-in menu below `md`.
- **Pricing cards draw what you pay with in stars** (`src/components/pricing/`): a constellation key (BYOK), one star per monthly credit, grouped by run cost (Pro), and seats orbiting a shared pool (Team). Each card has one control that changes its picture, and the numbers come from `costs.ts`. Each card sits in a thick glowing metal frame (`CardFrame.tsx`: ice, gold, blue) with a star on two corners; a light circles Pro's frame all the time and the others on hover. The cards rise in one by one by themselves when the page loads, never on scroll. With reduced motion everything is shown at once and stays still. Only Pro has a solid gold button.
- **One star is one credit** wherever credits are pictured. `/pricing` also has a month planner (`CreditPlanner.tsx`): sliders for each kind of run light up Pro's 200 stars, then top-up packs.
- `StarGrid` is as wide as its parent. In a centred column, wrap `PageHeader` in a full-width box, or the stars shrink to the heading's width (done on `/pricing` and `/blog`; `/docs` has its own sky; the other pages still have the small one). It's drawn on a canvas; keep it that way, since 420 animated SVG stars made pages choppy.
- **Links have no underline**, at rest or on hover. Inside text, use `textLinkClass`, or `articleProseClass` for a whole article (`src/components/textLink.ts`): a soft gold highlight, so links don't rely on colour alone. Titles and lists turn gold on hover. Older pages still have underlines; change them when each page is redesigned.
- **Blog:** every post has a constellation of its subject as its cover. The newest post is large, the rest are rows (`PostPreview.tsx`). Articles open with the title on the left and the cover on the right (stacked below `lg`), with a contents list on large screens, at least one figure made for the post, and Read Next.
- **Sliders** use `StarSlider` (`src/components/pricing/`), never the browser's own look: a star rolls along a string of stars and lights the ones it passes. The real range input lies invisibly on top.
- **Footer:** a planet's edge with a star rising, then links in groups (`site.footerNavigation`). On hover a star turns into place beside the link; on the link's own page it stays (`FooterLink.tsx`). The top menu does the same with the star under the link; both use `HoverStar`.
- **Docs:** the home page opens on a sky with the title in the middle and one star per guide on a route around it (`DocsHero.tsx`): pointing at a star lights the way there, and below `lg` only the sky and title show. Under it, each guide has a picture card (`GuideCards.tsx`), with real app screenshots where there are any. The user found a plain list of links and a picture pushed down by a notice underwhelming: open with the picture, put `<Notice />` last. A guide has the trail as its menu on the left, the text in the middle and a contents list on the right (from `xl`), with previous and next links at the end. FAQ questions stay in sentence case.
- Accessibility: every icon-only button gets `sr-only` text; links that wrap a card use the `after:absolute after:inset-0` pattern; animations respect `usePrefersReducedMotion`; tap targets are at least `min-h-11`.
