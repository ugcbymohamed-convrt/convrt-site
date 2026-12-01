# Brand entity: making CONVRT Studio identifiable (1 Dec 2026)

Goal: search engines and AI assistants can identify **CONVRT Studio** as one independent business at **https://www.convrt.studio/**, associate it with that domain, describe its services and cite its official pages. This is about *clarity of identity*, not about ranking claims. Nothing here promises rankings, citations or mentions.

## What states the identity, and where

| What | Where | Source of truth |
|---|---|---|
| Official name `CONVRT Studio` (the only approved name: `docs/brand-name.md`; no short-name alias anywhere) | Organization / WebSite JSON-LD on every page, `og:site_name`, homepage and About titles, About H1, `/press` | `BRAND` in `src/seo/businessKnowledge.js` |
| Canonical website `https://www.convrt.studio/` | `SITE_URL`, canonical tags, Organization `url`, WebSite `url`, apex → www 308 in `vercel.json` | `src/config.js` |
| Organization identifier | `https://www.convrt.studio/#organization` on every page of every language (ONE entity; only `description` and `disambiguatingDescription` are in the page's language) | `ORG_ID` in `src/seo/structuredData.js` |
| WebSite identifier | `https://www.convrt.studio/#website`, **defined on all four homepages** (identical), referenced by `@id` elsewhere | `webSiteNode()` |
| One-sentence definition | Homepage section "What is CONVRT Studio?" (plain HTML, every language), first FAQ answer (visible accordion + FAQPage JSON-LD), `/press` | `ENTITY_DEFINITION` in `src/content/entityFacts.js` |
| Official profiles (`sameAs`) | Organization JSON-LD, `/press`, footer, About | `COMPANY_LINKEDIN_URL`, `INSTAGRAM_URL` in `src/config.js` |
| Company facts and press information | `/press`, `/es/press`, `/fr/press`, `/ar/press` | `src/content/press.js` (words), `src/components/about/PressLayout.jsx` (layout) |
| Entry prices on About and `/press` | `pricingLine(locale)` | business data through `money()`: USD in English and Arabic, the approved EUR table in Spanish and French; no VAT wording in Arabic |

## sameAs: only verified official business profiles

`sameAs` = Instagram `@convrtcreativestudio` + the company LinkedIn page. The founder's personal LinkedIn belongs to the founder `Person`, never to the Organization.

**Company LinkedIn URL is now the vanity URL** `https://www.linkedin.com/company/convrtstudio/` (was the numeric `…/company/123164137/`). Identity proof, 1 Dec 2026: the vanity page is titled "CONVRT Studio | LinkedIn" and its own HTML carries `urn:li:organization:123164137`, the numeric id the site used before, so both URLs are the same company page. The vanity URL can be opened without signing in; the numeric one only redirects to the LinkedIn login. This closes the open item from GEO Work Package 2.

Add a profile to `sameAs` only when (1) it exists, (2) it belongs to CONVRT Studio and the owner confirmed it, and (3) its name, link back and description agree with this page. Do not add the founder's personal site, directories that list the company without the owner's claim, or any profile of another business.

## Founder experience is not company experience

The four figures in `src/lib/siteStats.js` are the founder's combined professional experience (owner, 22 Nov 2026). On `/press` they appear **only** in their own section with the disclosure printed under them plus "They are not figures for CONVRT Studio alone". They are never in a company definition, the company-facts list, the Organization JSON-LD or the FAQ answer (`tests/brand-entity.test.mjs` checks all four). No founding date, employee count, office, award, rating or review exists anywhere in the markup because none was supplied.

## What is deliberately NOT done

* No other company is named, compared or contrasted anywhere on the public site, in structured data or in the FAQ. The identity is established by stating who CONVRT Studio is and which website and profiles are official (the only `convrt.<tld>` domain printed on `/press` is `convrt.studio`; the test enforces it).
* No `foundingDate`, `numberOfEmployees`, `aggregateRating`, `review`, `award`, address beyond the country, or `areaServed`.
* No `llms.txt` (an optional convention that no major crawler documents as required; see `docs/technical-seo-health-check.md`).
* robots.txt is unchanged: `User-agent: *` / `Allow: /` / `Disallow: /api/` plus both sitemaps. No crawler is singled out, so `Googlebot`, `bingbot`, `OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot` and the others all get the same prerendered HTML (verified against production on 1 Dec 2026: HTTP 200, identical 282,409 bytes for 16 user agents).

## Pages that change when this branch is released

`/`, `/es/`, `/fr/`, `/ar/` (title, description, definition, first FAQ question), `/about` ×4 (title, description, entry prices, link to `/press`), `/press` ×4 (new), `/contact` ×4 (it shares the homepage FAQ component, so its FAQ now also starts with "What is CONVRT Studio?", and its footer carries the new LinkedIn URL) plus the footer link on every page. IndexNow (dry run against the previous production build) would announce 16 URLs: the four homepages, the four About pages, the four Contact pages and the four new `/press` pages (the limit before approval is 30).

## Translations to review

The Spanish, French and Arabic sentences added on 1 Dec 2026 were written from the English and from the owner-approved About copy of each language; they have not been read by a native speaker yet: `src/i18n/{es,fr,ar}/dict-entity.js` (definition, FAQ answer, link labels), `src/content/press.js` (the whole `/press` page), the entry-price sentence in `src/content/entityFacts.js`, the extra sentence at the end of the "Find us" item and the new price sentence in `src/content/about/{es,fr,ar}.js`, the localized titles and descriptions in `src/i18n/{es,fr,ar}/seo.js` and the Arabic `disambiguatingDescription` in `src/i18n/orgDescription.js`. The About copy files say "edit only to apply new supplied text": these additions are the exception, made on the owner's instruction of 1 Dec 2026.

## Decisions made here that the owner may reverse

1. **Titles end `| CONVRT Studio`** (the owner's brand-name rule of 1 Dec 2026, `docs/brand-name.md`, merged into this branch from `brand-convrt-studio`); the homepage, About and `/press` titles all name the brand, and `og:site_name` is `CONVRT Studio`.
3. **About now states the two entry prices** (paid social from the Creative Testing Sprint monthly price, organic from Organic Light), read from the business data. An earlier guard (GEO Work Package 1) kept prices off About to avoid a second Pricing page; the tests now allow exactly these two figures and nothing else. `/about` and `/press` therefore count as priced pages for the Spanish, French and Arabic release gates (`*_PRICED_PAGES`).
4. **Brand-asset wording on `/press`** ("please use the name CONVRT Studio and link to www.convrt.studio") is a request, not a licence. The owner has not stated brand-usage rules.
5. **"This is the official website of CONVRT Studio"** is stated on `/press`. It is true by construction, but it is an assertion the owner should be comfortable with.

## Adding to this later

* A new fact about the company: add it to `src/content/press.js` in all four languages and, if it belongs in the definition, to `ENTITY_DEFINITION` (then the three `dict-entity.js` files, or the build refuses the translated pages).
* A new official profile: `src/config.js`, then `BRAND.socialProfiles` and the press profile list; see the sameAs rules above.
* Run `node --test tests/brand-entity.test.mjs` (builds the site) and `npm run seo:audit`.

## Released together with (1 Dec 2026)

The owner's approved whole-dollar usage-rights extension fees (Sprint $950 / $1,500 / $2,650, Sprint Plus $1,700 / $2,700 / $4,750) were released in the same Production deployment. They live only in `src/seo/businessKnowledge.js` (see `docs/business-knowledge-and-structured-data.md`); the unpublished usage-rights blog article and its cover image were NOT part of this release.
