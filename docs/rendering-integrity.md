# Rendering integrity (4 Dec 2026)

Every indexable page must ship **real, route-specific content in its HTML**, and that content must **survive JavaScript**. This document records the incident that
made this a permanent rule, how the protection works, and what to do when a check fails.

## The incident

Search Console's live inspection of `https://www.convrt.studio/ar/case-studies/graspo` showed a black page with only the cookie banner, and an exported HTML whose
`<div id="root" data-ssr-path="…">` was empty.

What we established:

- The production HTML was never empty. The HTTP response for that URL (and for every other URL) carries the complete page: headline, text, links, structured data.
- The browser entry (`src/main.jsx`) hydrated the page after loading the language dictionary, but it did **not** wait for the page's own code chunk (`React.lazy`), and
  it hydrated even when a prerequisite had failed (`ready.then(attach, attach)`).
- The app had **no error boundary**. React 18 unmounts the whole tree on an uncaught render, effect or lazy-load error. When a route chunk could not be fetched (a skipped
  or failed resource in a crawler's renderer, a dropped request, a deployment that replaced the file), `React.lazy` threw and the complete prerendered page was replaced by an empty root.
  The cookie banner is mounted in its own root, so it survived: exactly the picture Search Console showed.
- Reproduced in headless Chromium: blocking one route chunk empties the root (0 children, 0 characters); simulating a missing browser API (`IntersectionObserver`) does the same.
- Scope: site-wide. Blocking lazy chunks blanked **59 of 60** sitemap URLs on production (only `/es`, which has no lazy chunk, survived). In normal conditions
  (desktop, throttled mobile, JavaScript off) 0 of 60 were blank and none logged a hydration or console error, so the failure needs a failed resource or runtime error.
- Not the cause: the cookie banner (own root, never gates content), prerendering (complete HTML for every route), the sitemap, canonicals, hreflang.

Which exact request failed inside Google's renderer is visible only in Search Console (*Test live URL → View tested page → More info → Page resources / JavaScript
console messages*); the mechanism above is what any such failure triggers.

## The fix

| Layer | Where | What it does |
|---|---|---|
| Load before hydrating | `src/main.jsx`, `chunkLoadersFor()` in `src/App.jsx`, `src/lib/routes/lazyPage.js` | The page's own chunk(s), the dictionary and route data are fetched first (one retry). If they cannot be loaded, the page is **not hydrated**: the served HTML stays exactly as sent (`<html data-hydration="skipped">`). |
| Never an empty root | `src/components/ErrorBoundary.jsx` | The app is wrapped in a boundary. A render/effect/lazy error falls back to the server-rendered markup captured before hydration, never to nothing. Optional chunks (the Showcase "Long-term clients" gallery) have their own local boundary. |
| Content gate in the build | `vite-plugin-static-routes.js` → `src/lib/routes/pageIntegrity.js` | Every page is checked as it is written; any problem fails `npm run build`, so Vercel never deploys it. |
| Content gate for IndexNow | `scripts/indexnow/live.mjs`, `run.mjs`, workflow step | A page without real content (built or live) is never announced and stays pending. The workflow runs `validate-dist` before anything is submitted. |
| Browser regression | `scripts/audit-rendering.mjs`, `.github/workflows/rendering-validation.yml` | Real Chromium loads every page with JavaScript on and off, then with lazy chunks blocked, the dictionary blocked, all scripts blocked and a browser API missing. Content must be present in every case. |

No crawler-specific HTML, no user-agent logic, no hidden text: users, crawlers and the failure fallback all see the same server-rendered markup. Cookie consent still controls
tracking only (it has its own root and never gates content).

## What is checked (per route, never one universal threshold)

`src/lib/routes/pageIntegrity.js`, with each route's expectations from `src/lib/routes/pageExpectations.js`:

- `<div id="root">` exists, is not empty, and carries `data-ssr-path` equal to the route; no Suspense fallback marker
- exactly one non-empty `<h1>`; `<main>` has text; at least five crawlable internal links (private creator pages exempt)
- `<html lang>` / `dir` match the route's language; canonical is exactly the route's canonical; indexable pages carry no `noindex`, noindex pages do
- translated pages are in their language (Arabic script share, English function-word share for Spanish and French; limits calibrated on the real build, wide margins)
- **blog article**: the `<h1>` is the article's own title, the article's own opening paragraph is in `<main>`, and `<main>` is at least half the body's length
- **every other page**: `<main>` text is at least half the length recorded for that exact route in `tests/fixtures/rendering-baseline.json` (a copy edit passes, a gutted page fails)
- `tests/rendering-integrity.test.mjs` also checks sitemap ↔ HTML agreement in all languages, that no two pages share a body (except the documented `/case-studies*` duplicates) and that indexable headlines are unique per language

## Commands

```bash
npm run build                                # fails on any problem
npm run validate:dist                        # same checks over ./dist (also: --only /ar/case-studies/graspo,/pricing)
node scripts/validate-dist.mjs --write-baseline   # after an INTENTIONAL content change, record the new text lengths
npm test                                     # includes tests/rendering-integrity.test.mjs

# browser audit (needs: npm i --no-save playwright-core; a Chromium)
node scripts/serve-dist.mjs dist 4871 &
node scripts/audit-rendering.mjs --base http://localhost:4871 --urls dist --dist dist --faults --exclude '^/creator-'
node scripts/audit-rendering.mjs --base https://www.convrt.studio --urls sitemap     # production, after a deployment (read-only)
```

## When a check fails

- **Build fails with "Rendered-content check failed"**: the message names the route and the problem. Fix the content or the component; never weaken the check. A new non-blog
  page needs its baseline: run `node scripts/validate-dist.mjs --write-baseline` and review the diff of `tests/fixtures/rendering-baseline.json`.
- **A blog article fails**: the article's title must be the `<h1>` and its first paragraph must render; look for a Markdown syntax error or a missing body (`docs/blog-publishing.md`).
- **Browser audit shows a page blank under a fault**: something new throws during hydration or loads a lazy chunk the entry does not know about. Load it through `lazyPage()` in
  `src/App.jsx` (so `chunkLoadersFor` awaits it) or wrap the optional piece in `<ErrorBoundary>`.
- Never add `React.lazy` directly to a route, never make a component throw on a missing browser API, and never gate content on consent, a video or an animation.

Nothing here claims a page is indexed: only Search Console can confirm that.
