# SEO metadata and heading standard (30 Nov 2026)

How titles, descriptions and headings are produced on convrt.studio, the targets they are checked against, and the command that checks them. The audit that led to this
(Bing Site Scan reported over-long meta descriptions and multiple H1s) is summarised at the end.

## Where the copy lives (one source of truth per language)
| What | File |
|---|---|
| English title, description, social copy, indexing | `src/seo/siteSeo.js` (`SITE_SEO`) |
| Spanish / French / Arabic | `src/i18n/{es,fr,ar}/seo.js`, keyed by the English path |
| Blog articles | front matter of `src/content/blog/**.md` (`title`, `description`, `ogTitle`, `ogDescription`) |
| The homepage `<head>` | `index.html` (a test keeps it identical to `SITE_SEO['/']`) |

The server-rendered HTML and the browser's head updates both read these files, so a direct load, an in-app navigation and a language switch give the same head.

## Targets (editorial, not search-engine rules)
- **Title** about 45 to 60 characters, ending in `| CONVRT Studio` (never the short `| CONVRT`: the brand is always written in full, `docs/brand-name.md`). The 16-character suffix leaves about 44 characters for the descriptive part, so keep that part short and keep the primary keyword first.
- **Description** about 120 to 160 characters, specific to the page, in the page's own language.
- Google publishes **no** fixed length for either: the result is cut to the device width. Bing's own Site Scan thresholds could not be confirmed from Microsoft's documentation, so
  160 characters is used as a prudent working limit. These numbers are reported as **warnings** and never fail the build; a natural, good description may exceed them.
- Never truncate a sentence only to fit a count, never add a price, guarantee or result that is not in the business data.

## Headings
- ONE H1 per indexable page: the page's main topic. Marketing headlines stay (the homepage keeps "Creatives designed to convert").
- H2 = major sections, H3 = items inside a section, no skipped levels. A label, eyebrow, badge, statistic or button is not a heading (use `<p>`/`<span>`).
- Blog articles: the article title is the only H1, sections are H2, sub-sections H3. A blog index whose cards follow the H1 directly uses `<ArticleCard as="h2" />`.
- **Rolling headline words** (`ReelWord` in `UgcHero.jsx`, the homepage word): the H1 must contain ONE word at every moment. The incoming word is drawn by CSS
  (`.ugc-reel-in::before { content: attr(data-w) }`), never as a second text node, otherwise a crawler that renders the page mid-animation reads "to convrt.resonate.".
- Package names on `/pricing` are H2 (each package is its own major section, labelled by `aria-labelledby`); the two "Custom" cards are in different tabs.

## The check
```
npm run build
npm run seo:audit                     # summary, exit 1 on a technical ERROR
node scripts/seo-audit.mjs --verbose  # every warning
node scripts/seo-audit.mjs --json out.json --csv out.csv --dist other/dist   # machine-readable, or audit another build
```
`tests/seo-metadata-headings.test.mjs` runs the same checker on a fresh build inside `npm test`.
- **ERROR (fails the test):** not exactly one `<title>` or description tag; a missing, multiple or empty H1 on an indexable page; an empty heading; a wrong `<html lang>` or
  missing `dir="rtl"`; an absurd length (title over 120, description over 320).
- **WARN (printed, never fails):** title over 60 or under 20, description over 160 or under 70, a heading-level jump, a hidden heading, the same title/description/H1 on two
  indexable pages of one locale (a page that canonicalises to another URL, like `/case-studies`, is a declared duplicate and is skipped).
- Non-indexable pages (offers, utilities, creator pages, blog indexes) are audited for the technical errors too and keep their `noindex` directive.

## Audit summary (Nov 2026)
- 91 prerendered pages (en 28, es 21, fr 21, ar 21); 64 indexable. Production and the new build were both opened in Chromium at 1440 and 390 px and compared with the raw HTML.
- No page had more than one H1 in the raw or settled DOM. What Bing most likely read as duplicated heading text was the rolling word: for about half a second per cycle the H1
  held two words ("convrt.resonate.") on the UGC, Spokesperson, Organic and SaaS pages in all four languages and on the mobile homepage. Fixed (see above).
- 23 descriptions and 10 titles were over the targets: shortened in all four languages. Brand suffix unified. Blog index cards no longer jump from H1 to H3, and the About
  "at a glance" labels are paragraphs, not H3s (the Arabic line-height is kept by `.about-label`).
- Left as they are on purpose: the homepage section headline "Worked with 500+ clients" (the owner's headline phrase), hidden tab content on `/pricing` (tabs), the two
  "Custom" package headings, the creator and admin utility pages' screen-reader H1.
- Not implemented on the site: IndexNow.


## Brand name
Always refer to the business as CONVRT Studio. Never shorten the brand name to CONVRT or change its capitalisation. This applies to every locale, all website content, metadata, structured data, blog articles and future marketing materials. Titles, descriptions, `og:site_name`, Twitter cards, Organization.name and WebSite.name all read "CONVRT Studio" (`src/brand.js`); the Organization has no standalone "CONVRT" alias. See `docs/brand-name.md`.

## Justified title-length exceptions (2 Dec 2026)
A client name, a commercially important term or a meaningful geography is never cut just to reach 60 characters. When shortening other words is not enough, the page gets an entry in `TITLE_EXCEPTIONS` in `scripts/seo-audit.mjs` (its own cap, with the reason); beyond its own cap it warns again. Current entries: `/case-studies/elyon` (65, "Elyon Dubai" + "Creator-Led") and `/fr/case-studies/elyon` (61, "Elyon Dubai" + "annonces"). Always keep the full `| CONVRT Studio` suffix.
