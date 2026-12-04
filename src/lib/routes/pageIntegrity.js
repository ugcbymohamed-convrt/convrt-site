/* Page integrity: does a built (or live) HTML page carry REAL, route-specific content, not just metadata and an empty application root?

   One dependency-free module, used by the production build (vite-plugin-static-routes.js fails the build on any problem), by `node scripts/validate-dist.mjs`, by the tests
   (tests/rendering-integrity.test.mjs) and by the search-engine submission gate: a page that fails here is never announced to search engines.

   Origin (4 Dec 2026): Search Console rendered /ar/case-studies/graspo as an empty page. The raw HTML was complete; the app removed it in the browser. This file guards the
   half the server controls (the HTML must be complete and specific to its route); scripts/audit-rendering.mjs guards the half the browser controls (the content must survive JavaScript).

   The checks are route-specific (each route brings its own expectation: its locale, canonical, indexing flag, headline, required text), never one universal word-count threshold. */

import { parseHtml, find, rawText, squish } from './htmlReader.js'

const textOf = (node) => squish(rawText({ children: (node.children ?? []).filter((c) => !(c.tag === 'script' || c.tag === 'style' || c.tag === 'noscript')).map((c) => (c.tag ? { children: [{ text: textOf(c) }] } : c)) }))

/* The facts a crawler (or an inspection tool) can read from one page's HTML. */
export function inspectPage(html) {
  const doc = parseHtml(html)
  const htmlEl = find(doc, (n) => n.tag === 'html')[0]
  const links = find(doc, (n) => n.tag === 'link')
  const metaOf = (name) => find(doc, (n) => n.tag === 'meta' && n.attrs.name === name)[0]?.attrs.content ?? null
  const rootEl = find(doc, (n) => n.tag === 'div' && n.attrs.id === 'root')[0]
  const main = rootEl ? find(rootEl, (n) => n.tag === 'main')[0] : undefined
  const h1s = rootEl ? find(rootEl, (n) => n.tag === 'h1').map((h) => squish(textOf(h))) : []
  const rootText = rootEl ? textOf(rootEl) : ''
  const mainText = main ? textOf(main) : ''
  return {
    htmlLang: htmlEl?.attrs.lang ?? null,
    htmlDir: htmlEl?.attrs.dir ?? null,
    title: squish(rawText(find(doc, (n) => n.tag === 'title')[0] ?? { children: [] })),
    canonical: links.filter((l) => l.attrs.rel === 'canonical').map((l) => l.attrs.href),
    robots: metaOf('robots'),
    hreflang: links.filter((l) => l.attrs.rel === 'alternate' && l.attrs.hreflang).length,
    rootFound: Boolean(rootEl),
    rootEmpty: Boolean(rootEl) && (rootEl.children ?? []).length === 0,
    ssrPath: rootEl?.attrs['data-ssr-path'] ?? null,
    h1s,
    mainText,
    rootText,
    internalLinks: rootEl ? find(rootEl, (n) => n.tag === 'a' && /^\/[^/#]|^\/$/.test(n.attrs.href ?? '')).length : 0,
    suspenseFallback: /<!--\$!-->/.test(html),
  }
}

/* Words that mark English prose. A Spanish or French page that is mostly these is English copy under a translated URL. */
const EN_STOP = new Set(['the', 'and', 'with', 'your', 'you', 'that', 'this', 'are', 'our', 'from', 'will', 'have', 'what', 'which', 'their', 'they'])
export function localeProfile(text) {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? []
  const letters = text.match(/\p{L}/gu) ?? []
  const arabic = letters.filter((c) => /\p{Script=Arabic}/u.test(c)).length
  return { words: words.length, englishStopShare: words.length ? words.filter((w) => EN_STOP.has(w)).length / words.length : 0, arabicShare: letters.length ? arabic / letters.length : 0 }
}

/* Highest English-stopword share a translated page may have (client quotes and product names stay English by rule), and the lowest Arabic-script share an Arabic page must have. */
export const LOCALE_LIMITS = { es: 0.03, fr: 0.03, arabicMin: 0.35 }

/* expect = {
     path, locale ('en'|'es'|'fr'|'ar'), htmlLang, dir,         what the page must declare
     canonical,                                                 the exact canonical URL (or null: the page carries none)
     indexable,                                                 true → no robots tag (and the page is in the sitemap); false → a noindex robots tag
     minMainText,                                               route-specific floor for the text inside <main> (from the committed baseline, or the article's own body)
     mustContain: [strings],                                    text the route cannot be without (an article's opening paragraph, a case study's headline figure)
     h1Equals,                                                  the exact headline (blog articles: the article title)
     minLinks (default 5), localeCheck (default true for indexable translated pages)
   } → array of plain-English problems; empty = the page is sound. */
export function pageProblems(html, expect) {
  const p = inspectPage(html)
  const out = []
  const where = expect.path
  if (!p.rootFound) return [`${where}: no <div id="root"> in the HTML`]
  if (p.rootEmpty) out.push(`${where}: the application root is EMPTY (metadata-only page; search engines would index nothing)`)
  if (p.ssrPath !== expect.path) out.push(`${where}: data-ssr-path is ${p.ssrPath === null ? 'missing' : `"${p.ssrPath}"`}, expected "${expect.path}"`)
  if (p.suspenseFallback) out.push(`${where}: contains a Suspense fallback marker (the server render did not finish)`)
  if (p.h1s.length !== 1) out.push(`${where}: ${p.h1s.length} <h1> (exactly one is required)`)
  else {
    if (p.h1s[0].length < 3) out.push(`${where}: the <h1> is empty`)
    if (expect.h1Equals && p.h1s[0] !== squish(expect.h1Equals)) out.push(`${where}: <h1> is "${p.h1s[0].slice(0, 60)}", expected "${expect.h1Equals.slice(0, 60)}"`)
  }
  if (!p.mainText) out.push(`${where}: <main> has no text`)
  else if (expect.minMainText && p.mainText.length < expect.minMainText) out.push(`${where}: <main> text is ${p.mainText.length} characters, this route needs at least ${expect.minMainText} (content was lost)`)
  for (const needle of expect.mustContain ?? []) if (!squish(p.mainText).includes(squish(needle))) out.push(`${where}: the page does not contain its required text "${needle.slice(0, 50)}"`)
  if (p.internalLinks < (expect.minLinks ?? 5)) out.push(`${where}: ${p.internalLinks} internal links (at least ${expect.minLinks ?? 5} expected)`)
  if (expect.htmlLang !== undefined && (p.htmlLang ?? 'en') !== expect.htmlLang) out.push(`${where}: <html lang> is "${p.htmlLang}", expected "${expect.htmlLang}"`)
  if (expect.dir !== undefined && (p.htmlDir ?? 'ltr') !== expect.dir) out.push(`${where}: <html dir> is "${p.htmlDir}", expected "${expect.dir}"`)
  if (expect.canonical !== undefined) {
    if (expect.canonical === null ? p.canonical.length : p.canonical.length !== 1 || p.canonical[0] !== expect.canonical) out.push(`${where}: canonical is ${JSON.stringify(p.canonical)}, expected ${JSON.stringify(expect.canonical)}`)
  }
  if (expect.indexable === true && p.robots && /noindex/i.test(p.robots)) out.push(`${where}: is indexable but carries robots "${p.robots}"`)
  if (expect.indexable === false && !(p.robots && /noindex/i.test(p.robots))) out.push(`${where}: must be noindex but carries robots ${JSON.stringify(p.robots)}`)
  const check = expect.localeCheck ?? (expect.indexable !== false && expect.locale && expect.locale !== 'en')
  if (check && p.mainText) {
    const prof = localeProfile(p.mainText)
    if (expect.locale === 'ar' && prof.arabicShare < LOCALE_LIMITS.arabicMin) out.push(`${where}: only ${(prof.arabicShare * 100).toFixed(0)}% of the text is Arabic (wrong-language content?)`)
    if ((expect.locale === 'es' || expect.locale === 'fr') && prof.englishStopShare > LOCALE_LIMITS[expect.locale]) out.push(`${where}: ${(prof.englishStopShare * 100).toFixed(1)}% of the words are English function words (English copy on a ${expect.locale} page?)`)
  }
  return out
}
