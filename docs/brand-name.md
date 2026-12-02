# Brand name: CONVRT Studio (1 Dec 2026)

> Always refer to the business as CONVRT Studio. Never shorten the brand name to CONVRT or change its capitalisation. This applies to every locale, all website content, metadata, structured data, blog articles and future marketing materials.

The owner's decision: the only approved public name is **CONVRT Studio**, spelled and capitalised exactly like that in English, Spanish, French and Arabic. It is never translated or
transliterated (the Arabic site keeps the Latin "CONVRT Studio"). Incorrect: `CONVRT`, `Convrt`, `Convrt Studio`, `CONVRT STUDIO`, `convrt studio`.

## Where the name lives
| What | Where |
|---|---|
| The constant | `src/brand.js` (`BRAND_NAME`); `BRAND.name` in `src/seo/businessKnowledge.js` and `og:site_name` in `src/lib/headSpec.js` read it. `BRAND.shortName` no longer exists. |
| Copy | spelled out in the content files, components, the es/fr/ar dictionaries (keyed by the English sentence, so the key and its translations carry the same name), blog articles |
| Metadata | `src/seo/siteSeo.js`, `src/i18n/{es,fr,ar}/seo.js`, `index.html`, blog front matter. Titles end `| CONVRT Studio` |
| Structured data | Organization.name = WebSite.name = "CONVRT Studio", one Organization `@id` (`https://www.convrt.studio/#organization`) in every locale, no `alternateName` "CONVRT" |
| Capitals-styled labels | `src/components/BrandText.jsx` keeps "CONVRT Studio" in mixed case inside CSS-`uppercase` eyebrows (otherwise the screen would show "CONVRT STUDIO") |

## Writing style
Say "CONVRT Studio" once per paragraph or heading where the reader needs the name; otherwise "we" / "our". Do not stuff the name into descriptive headings (the H1 of a service page names
the service, not the brand). Possessive: "CONVRT Studio's" / « de CONVRT Studio » / "de CONVRT Studio".
In Arabic text the name stays Latin (`CONVRT Studio`); two Latin words with a space form one left-to-right run, so it needs no extra markup (use `<bdi dir="ltr">` only next to digits or symbols).

## Technical identifiers keep their spelling (never "fix" these)
The domain and URLs (`convrt.studio`, slugs, canonical, hreflang), e-mail addresses, the Instagram handle, repository / Vercel project names, API identifiers, environment variables,
storage keys (`convrt_language`, `convrt_consent_v1`, ...), event names (`convrt:open-consent`), CSS classes, file names, analytics configuration, third-party brand names, and the
IndexNow integration.

## Documented exceptions (the allow-list in `scripts/brand-check.mjs`)
1. **Slogan "Made to convrt."** (owner-approved 2026-12-01 as intentional): a pun on "convert", not the business name. The hero H1 ends in a rolling word (UgcHero, organic and spokesperson hero configs, the `.ugc-reel` element), and the check also skips the exact phrase "Made to convrt" wherever it is written (`SLOGAN`).
2. **`production: 'convrt'`**: a data flag in `src/content/portfolio.js` (never displayed).
3. **Marketing-consent wording v1 and v2** (`src/content/marketingConsent.js`): immutable records of the exact words earlier visitors saw. The current version is **v3**, which writes the full name.
4. **Download file name** `CONVRT-creator-agreement-<id>.html`.
5. **Old-anchor derivation** (`src/lib/blog/markdown.js`): the code that rebuilds the previous heading id from the short name; never displayed.
6. **Visual wordmarks and URLs are not text.** The logo, favicon, apple-touch icon, share images and client video artwork keep their artwork unchanged (owner decision 2026-12-01; `NOT_SCANNED_ASSETS` in the script). Domain names, e-mail addresses, handles, storage keys and slugs are technical tokens and skipped by rule.
Comments in code are not scanned. A new exception needs an entry in `ALLOW` with its reason and a line here.

## The check
```
npm run build
node scripts/brand-check.mjs            # source + dist, exit 1 on any incorrect reference
node scripts/brand-check.mjs --dist other/dist --no-source
node --test tests/brand-consistency.test.mjs
```
The source scan reads every string, template and JSX text of `src/**` and `api/**` (via `@babel/parser`, so comments and identifiers are skipped), the blog articles and `index.html`.
The dist scan reads the visible text, the `alt` / `title` / `aria-label` / `content` attributes and the JSON-LD of every built page. The test also checks the structured data, `og:site_name`, canonical domain and the verbatim permanent rule in CLAUDE.md and the guides.

## Legal and approved documents
Only the brand token changed; the legal operator (Mohamed Doukkali Azizi, NIF, address) is untouched. Because the creator Portfolio Agreement and Creator Privacy Notice wording changed, their
internal revision ids were bumped (`agreement-2026-12-r3`, `privacy-2026-12-r6`, as `src/content/creatorLegal.js` requires; old signed records are not rewritten) and the owner should re-approve them.
In the privacy policy the former defined alias ("CONVRT", "we", "us") is now simply `trading as CONVRT Studio ("we", "us")` (owner-approved 2026-12-01): the trading name is the name, so no alias is needed; the same in es/fr/ar. Meaning is unchanged: the controller is the operator trading as CONVRT Studio, and "we"/"us" still resolve to it.

## Assets that still show only "CONVRT" (not redesigned; listed for the owner)
- `public/convrt-logo.svg` and `src/components/Logo.jsx`: the wordmark (drawn paths, no text) reads CONVRT. Nav, footer, PDF agreement header.
- `public/favicon.svg`, `public/apple-touch-icon.png`: the CV symbol.
- Open Graph share images `public/og/convrt-og.png`, `convrt-og-es.png`, `-fr.png`, `-ar.png`: check whether the burned-in text names the brand.
- Client-facing videos and posters that may show the CONVRT wordmark on screen.
- The Arabic/French/Spanish owner copy documents (CONVRT-ES.md etc.) still say "CONVRT" in places the site now renders as "CONVRT Studio".

## Side effects to know
- **Old anchors** keep working: a blog heading id derives from the heading text, so naming the brand changed it (`#what-does-convrt-charge-for-ugc-ad-production` became `#what-does-convrt-studio-charge-for-ugc-ad-production`). `legacyHeadingIds()` in `src/lib/blog/markdown.js` gives every heading that names the brand a second, zero-height anchor with the old id (same scroll offset), so a link shared earlier still lands on the section. The table of contents and new links use the current id. Covered by `tests/brand-compat.test.mjs` and the dist test.
- IndexNow: nearly every page's text changed, so the next Production run holds the batch for approval (limit 30). See the hand-over in the final report; nothing was submitted.
- Title suffix is 7 characters longer; less important wording was shortened so every indexable title stays within 60 characters. Client names (Elyon Dubai, Graspo) and geography are never cut for length: restore them and shorten something else, or document a per-page exception (`TITLE_EXCEPTIONS` in `scripts/seo-audit.mjs`; today `/case-studies/elyon` at 65 characters and `/fr/case-studies/elyon` at 61, owner-approved 2026-12-02).
