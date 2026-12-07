# CONVRT Blog — publishing guide

The blog lives at `/blog` (index) and `/blog/<slug>` (articles). **One Markdown file = one article.**
Nothing in the page code lists articles: add a file and it appears; delete it and it is gone.

> Asking Claude Code: *"Create a new article using this title and content: …"* is all you need to say.
> Claude should follow the checklist below, then run the tests and build.

## Add an article

1. Create `src/content/blog/<slug>.md`. **The file name is the URL slug** (`how-much-does-a-ugc-video-cost.md` → `/blog/how-much-does-a-ugc-video-cost`). Lowercase letters, numbers, hyphens.
2. Start from `src/content/blog/_template.md` (files beginning with `_` are ignored by the site).
3. Put images in `public/blog/<slug>/` (WebP, ideally ≤ 150 KB for the cover) and reference them as `/blog/<slug>/cover.webp`.
4. Set `status: draft` while writing. Preview it with `npm run dev` at `/blog/<slug>` — drafts are visible **only** locally, never in the index, never in production (their text is stripped from the build).
5. When ready, set `status: published` and a real `publishedAt` (`YYYY-MM-DD`). A future date stays hidden until that day.
6. Run `node --test tests/*.test.mjs` and `npm run build`. The build **fails with a plain-English message** if an article is invalid (bad category, missing alt text, broken internal link, missing image file…), so mistakes can't reach production.
   **Rendering gate (4 Dec 2026, `docs/rendering-integrity.md`):** the build also fails if an article would ship as a metadata-only or empty page: its title must be the page's `<h1>`, its opening paragraph must be in the HTML, and the page needs its links, language, canonical and indexing directive. After a build, `node scripts/validate-dist.mjs` repeats the check over `dist/`; the publishing routine must not deploy, and IndexNow will not announce, anything that fails it.

## Frontmatter reference

| Field | Required | Notes |
|---|---|---|
| `title` | yes | The page H1. ≤ 120 chars. |
| `excerpt` | yes | Card text and intro under the H1. ≤ 300 chars. |
| `category` | yes | `UGC & Video Ads` · `SaaS Video Marketing` · `E-commerce Creative` · `Creative Strategy` (label or slug). |
| `status` | yes | `draft` or `published`. |
| `author` | to publish | Real name only. |
| `publishedAt` | to publish | `YYYY-MM-DD`. |
| `updatedAt` | no | `YYYY-MM-DD`; shown as "Updated" and used as `dateModified`. |
| `featured` | no | `true` puts it in the big featured slot on `/blog` (newest wins if several; if none, the newest article is featured). |
| `image`, `imageAlt` | no (alt required with image) | Cover image, 1200×630 recommended. Without one, the card uses an abstract graphic. |
| `seoTitle` | no | Guideline ≤ 70 chars (a longer title is an **editorial-review warning in the build log, never a blocker**, and is never truncated; hard error only above 120). Default: `<title> \| CONVRT Studio`. A brand suffix on an article title is always the full name, `\| CONVRT Studio` (never the short `\| CONVRT`; `tests/seo-metadata-headings.test.mjs` enforces it). |
| `metaDescription` | no | ≤ 170 chars. Default: the excerpt. |
| `canonicalUrl` | no | Full `https://` URL. Default: `https://www.convrt.studio/blog/<slug>`. |
| `ogImage` | no | Social share image. Default: `image`. |
| `ogTitle`, `ogDescription` | no | Social-card copy (`og:title`, `og:description`, `twitter:*`) when it should differ from the SEO title / meta description. Guideline ≤ 90 chars for `ogTitle` (warning only; hard error above 140), ≤ 200 for `ogDescription`. Default: the SEO title and description. |
| `authorType` | no | `person` (default) or `organization`. With `organization` the BlogPosting `author` is the CONVRT Organization (use it for a house byline such as "CONVRT Studio"). |
| `related` | no | `[slug-a, slug-b]`. Otherwise same-category articles are suggested automatically. |
| `faq` | no | List of `q` / `a` pairs. Shown as an accordion **and** emitted as `FAQPage` data — only add real Q&As. |
| `toc` | no | Table of contents appears automatically with 3+ H2s; `true` / `false` overrides. |
| `noindex` | no | `true` keeps this one article out of search and the sitemap. |

Quote any value containing `#` or starting with a quote or bracket. Typos in field names are errors.

```yaml
faq:
  - q: How long does a UGC video take?
    a: A genuine, helpful answer.
```

## Body syntax

Normal Markdown, no raw HTML. Start sections at `##` (the title is the H1), use `###` below that.

- `**bold**`, `*italic*`, `` `code` ``, `[link text](/free-hooks)`, lists, `> quotes`, ``` fenced code ```, pipe tables.
- Internal links to other articles (`/blog/other-slug`) are checked at build time.
- Image: `![Alt text is required](/blog/slug/pic.webp "Optional caption"){width=1200 height=675}`
- Callout:
  ```
  :::callout Key takeaway
  Text with **formatting**.
  :::
  ```
- Self-hosted video: `::video{src="/blog/slug/demo.mp4" poster="/blog/slug/poster.webp" title="What it shows" caption="Optional"}`
- YouTube (privacy mode, lazy): `::youtube{id="VIDEO_ID" title="What it shows"}`

Every article page automatically gets: breadcrumb, author/date, cover image, table of contents, FAQ, a contextual
CTA to the Free Creative Growth Roadmap, and related articles.

## Editorial review (title-length warnings)

`validateFrontmatter` returns `warnings` next to `errors`. A `seoTitle` over 70 characters (or an `ogTitle` over 90) never stops a build: the build log prints a block named **Blog editorial review (n, not blocking)** listing each article and length, so an editor can decide. Never truncate a title or drop its keyword, client name or brand name to satisfy the guideline. Real mistakes (missing fields, bad dates, a title over 120 characters, broken links) stay errors.

## "Coming soon" topics (switched off)

The English `/blog` no longer shows a "Coming soon" section (owner, 2026-12-07). `src/content/blogPlanned.js` still lists the six old planned topics, but `src/BlogPage.jsx` does not pass them to
`buildIndexModel`, so nothing planned is rendered. To show them again, pass `PLANNED_TOPICS` instead of `NO_PLANNED_TOPICS` there. The planned topics never linked, never appeared in the sitemap and never produced structured data.

## Indexing and SEO

- **`/blog` is `noindex, follow` today.** It is controlled in two places that must agree:
  `BLOG_INDEXABLE` in `src/config.js` (meta robots tag) and the `/blog` `X-Robots-Tag` rule in `vercel.json`
  (header, so crawlers that don't run JavaScript see it too).
  To launch the index: set `BLOG_INDEXABLE = true` **and** delete the `headers` block from `vercel.json`.
  `node --test tests/blog.test.mjs` fails if the two disagree.
- Published article pages are indexable by default, independent of the index flag.
- Structured data: the index gets `CollectionPage`. Articles get `BlogPosting` + `BreadcrumbList`, plus `FAQPage`
  only when `faq` is filled in. Placeholders never get any.
- Each build writes `sitemap-blog.xml` listing **published articles only** (and `/blog` once it is indexable).
  `public/robots.txt` references both it and the main `sitemap.xml` (pages; see `src/lib/seo/sitemap.js`).
- Not-found slugs render a `noindex` "Article not found" state (the host serves the app shell for every URL,
  so the HTTP status is 200).

## Files

- `src/content/blog/*.md` — articles · `src/content/blogPlanned.js` — coming-soon topics
- `src/BlogPage.jsx`, `src/BlogArticlePage.jsx`, `src/components/blog/*` — index and article template
- `src/lib/blog/*` — parsing, validation, publish rules, SEO helpers (unit-tested in `tests/blog.test.mjs`)
- `vite-plugin-blog.js` — turns Markdown into modules, validates at build, strips drafts, writes the sitemap

## Articles in other languages (Spanish, French, Arabic)

The same system publishes articles in every site language. Nothing is created automatically and **no placeholder article, date or author may ever be added**; an article exists in a language only when someone has written and approved it in that language.

| | English | Spanish / French / Arabic |
|---|---|---|
| File | `src/content/blog/<slug>.md` | `src/content/blog/<es\|fr\|ar>/<slug>.md` |
| URL | `/blog/<slug>` | `/es/blog/<slug>`, `/fr/blog/<slug>`, `/ar/blog/<slug>` |
| Slug | ASCII, lowercase, hyphens | its own slug in that language (the same ASCII rule); a slug is unique within its language only |
| Index | `/blog` (always) | `/<locale>/blog`, **built only once that language has a published article** (`/ar/blog` is the existing noindex masthead until then) |

- **Metadata** is the article's own: `title`, `excerpt`, `seoTitle`, `metaDescription`, `category` (the label is shown in the article's language), `author` (real name), `publishedAt`, optional `updatedAt`. `dateModified` in structured data equals `updatedAt` or, if none, `publishedAt`; no date is invented.
- **Canonical** is the article's own URL; `<html lang dir>`, `og:locale` and `inLanguage` follow its language (Arabic is right-to-left).
- **Translation relationship.** Give the genuine versions of one article the same `translationGroup: some-key` (lowercase, numbers, hyphens), one article per language. hreflang (in the page and in `sitemap-blog.xml`) is emitted only between **published, indexable** members, reciprocally, with `x-default` on the English version when there is one. An article with no group, a draft, a future-dated or a `noindex` article never gets hreflang, and a language version is never presented as a translation unless you declared it.
- **Language selector on blog pages** (`src/lib/blog/languageLinks.js`): on an article the selector links to the genuine translation in each language (same `translationGroup`); where there is none, to that language's blog index when it has a published article (English always has one), otherwise to the language's homepage. Never a URL that would 404.
- **Internal links** inside an article must point at an article of the same language (`/es/blog/<slug>`); the build checks it. Link to the service, pricing and case-study pages with their localized paths (`/es/pricing`).
- **Draft / published** work as for English: `status: draft` is visible only locally; drafts are stripped from production builds; a future `publishedAt` stays hidden.
- **Sitemap:** `sitemap-blog.xml` lists every published, non-`noindex` article of every language (plus each language index when `BLOG_INDEXABLE` is on and it has an article). `/blog` stays `noindex, follow` until you approve `BLOG_INDEXABLE`.
- **Interface words** (breadcrumb, "By", "Updated", table of contents, FAQ heading, related articles, closing call to action, not-found text) are in `src/content/blogUi.js` (en, es, fr, ar).
- **Navigation:** the Blog menu entries are unchanged (English only, French links to the English blog). Add the Blog to the Spanish or Arabic menu only after the first article in that language is approved (`src/i18n/menu.js`).


## Brand name
Always refer to the business as CONVRT Studio. Never shorten the brand name to CONVRT or change its capitalisation. This applies to every locale, all website content, metadata, structured data, blog articles and future marketing materials. In articles write "CONVRT Studio" (once per paragraph is enough; use "we" / "our" otherwise), in every language including Arabic (keep the Latin spelling). `tests/brand-consistency.test.mjs` fails on any article that does not. See `docs/brand-name.md`.
