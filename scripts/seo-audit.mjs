#!/usr/bin/env node
/* SEO METADATA + HEADING AUDIT of the built site (dist/). Read-only; run `npm run build` first.

   node scripts/seo-audit.mjs                       summary + problems on the console, exit 1 on a technical ERROR
   node scripts/seo-audit.mjs --json out.json       also write every page's record (title, description, headings, ...) as JSON
   node scripts/seo-audit.mjs --csv out.csv         the same as one CSV row per page
   node scripts/seo-audit.mjs --dist some/dist      audit another build folder (for before/after comparisons)

   ERRORS are technical faults (no/duplicate <title>, no/duplicate description tag, empty or missing/multiple H1 on an indexable page, empty heading, wrong document
   language, noindex pages that carry no robots tag are not errors). WARNINGS are editorial or contextual (length targets, heading-level jumps, duplicates across pages).
   Length targets are EDITORIAL: Google publishes no fixed limit for titles or descriptions (the snippet is cut to the device width); the targets below are the working
   thresholds the team uses (title <= 60, description <= 160; Bing Site Scan's own thresholds could not be verified from Microsoft's documentation, so 160 is a prudent target). */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : null }
const DIST = path.resolve(arg('--dist') || path.join(ROOT, 'dist'))
export const TITLE_MAX = 60, TITLE_MIN = 20, DESC_MAX = 160, DESC_MIN = 70

/* JUSTIFIED PER-PAGE LENGTH EXCEPTIONS (owner decision 2026-12-02): a client name or a meaningful geography is never cut just to fit the 60-character working target.
   The page may be this long and no longer; anything beyond its own cap is still a WARN. Keep this list short and give every entry its reason. */
export const TITLE_EXCEPTIONS = {
  '/case-studies/elyon': { max: 65, why: 'Keeps the client name "Elyon Dubai" and the commercial term "Creator-Led" next to the full "| CONVRT Studio" suffix.' },
  '/fr/case-studies/elyon': { max: 61, why: 'Keeps "Elyon Dubai" and the natural French "annonces" next to the full "| CONVRT Studio" suffix.' },
}
const titleCap = (url) => TITLE_EXCEPTIONS[url]?.max ?? TITLE_MAX

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
const localeOf = (url) => (/^\/(es|fr|ar)(\/|$)/.exec(url) || [, 'en'])[1] // '/free-hooks' is English, not '/fr…'

/* Headings of the server-rendered body, in DOM order. A heading hidden with the `hidden` attribute, aria-hidden or display:none is reported as hidden. */
export function headingsOf(body) {
  const out = []
  const re = /<h([1-6])((?:\s[^>]*)?)>([\s\S]*?)<\/h\1>/g
  let m
  while ((m = re.exec(body))) {
    const attrs = m[2] || ''
    const inner = m[3]
    const text = decode(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
    out.push({ level: Number(m[1]), text, hidden: /\shidden(\s|=|$)|aria-hidden="true"|display:\s*none/.test(attrs) })
  }
  return out
}

export function auditHtml(url, html) {
  const head = html.slice(0, html.indexOf('</head>'))
  const body = html.slice(html.indexOf('<div id="root"'))
  const titles = [...head.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => decode(m[1]))
  const descs = [...head.matchAll(/<meta name="description" content="([^"]*)"/g)].map((m) => decode(m[1]))
  const attr = (re) => (head.match(re) || [])[1]
  const robots = attr(/<meta name="robots" content="([^"]*)"/) || ''
  const headings = headingsOf(body)
  const jumps = []
  let prev = 0
  for (const h of headings) { if (prev && h.level > prev + 1) jumps.push(`h${prev}→h${h.level} "${h.text.slice(0, 40)}"`); prev = h.level }
  const seen = new Map()
  for (const h of headings) { const k = `${h.level}|${h.text}`; seen.set(k, (seen.get(k) || 0) + 1) }
  return {
    url, locale: localeOf(url),
    indexable: !/noindex/i.test(robots) && url !== '/404', robots,
    lang: (html.match(/<html[^>]*\slang="([^"]*)"/) || [])[1] || '',
    dir: (html.match(/<html[^>]*\sdir="([^"]*)"/) || [])[1] || '',
    titleCount: titles.length, title: titles[0] || '', titleLen: (titles[0] || '').length,
    descCount: descs.length, description: descs[0] || '', descLen: (descs[0] || '').length,
    canonical: attr(/<link rel="canonical" href="([^"]*)"/) || '',
    ogTitle: decode(attr(/<meta property="og:title" content="([^"]*)"/) || ''),
    ogDescription: decode(attr(/<meta property="og:description" content="([^"]*)"/) || ''),
    h1Count: headings.filter((h) => h.level === 1).length,
    h1: headings.filter((h) => h.level === 1).map((h) => h.text),
    headings, headingCount: headings.length,
    emptyHeadings: headings.filter((h) => !h.text).length,
    hiddenHeadings: headings.filter((h) => h.hidden).length,
    levelJumps: jumps,
    duplicateHeadings: [...seen].filter(([, n]) => n > 1).map(([k]) => k),
  }
}

export function auditDist(dist = DIST) {
  const pages = []
  for (const f of walk(dist).filter((x) => /(^|\/)(index|404)\.html$/.test(x))) {
    const rel = path.relative(dist, f).replace(/\\/g, '/')
    const url = rel === 'index.html' ? '/' : rel === '404.html' ? '/404' : `/${rel.replace(/\/index\.html$/, '')}`
    pages.push(auditHtml(url, fs.readFileSync(f, 'utf8')))
  }
  return pages.sort((a, b) => a.url.localeCompare(b.url))
}

/* Problems: { level: 'ERROR' | 'WARN', code, url, msg } */
export function problems(pages) {
  const out = []
  const add = (level, code, p, msg) => out.push({ level, code, url: p.url, locale: p.locale, msg })
  const LANG = { en: 'en', es: 'es', fr: 'fr', ar: 'ar' }
  for (const p of pages) {
    if (p.titleCount !== 1) add('ERROR', 'title-count', p, `${p.titleCount} <title> elements`)
    else if (!p.title.trim()) add('ERROR', 'title-empty', p, 'empty <title>')
    if (p.descCount !== 1) add(p.indexable ? 'ERROR' : 'WARN', 'description-count', p, `${p.descCount} meta description tags`)
    if (!p.indexable) continue
    if (!(p.lang || '').toLowerCase().startsWith(LANG[p.locale])) add('ERROR', 'html-lang', p, `html lang="${p.lang}" on a ${p.locale} page`)
    if (p.locale === 'ar' && p.dir !== 'rtl') add('ERROR', 'html-dir', p, 'Arabic page without dir="rtl"')
    if (p.h1Count === 0) add('ERROR', 'h1-missing', p, 'no H1 in the server-rendered HTML')
    if (p.h1Count > 1) add('ERROR', 'h1-multiple', p, `${p.h1Count} H1 elements: ${p.h1.map((t) => `"${t.slice(0, 50)}"`).join(' | ')}`)
    if (p.h1Count === 1 && !p.h1[0]) add('ERROR', 'h1-empty', p, 'empty H1')
    if (p.emptyHeadings) add('ERROR', 'heading-empty', p, `${p.emptyHeadings} empty heading element(s)`)
    if (p.titleLen > 120) add('ERROR', 'title-excessive', p, `title ${p.titleLen} chars`)
    if (p.descLen > 320) add('ERROR', 'description-excessive', p, `description ${p.descLen} chars`)
    if (p.titleLen > titleCap(p.url)) add('WARN', 'title-long', p, `title ${p.titleLen} chars (target <= ${titleCap(p.url)}): ${p.title}`)
    if (p.titleLen && p.titleLen < TITLE_MIN) add('WARN', 'title-short', p, `title ${p.titleLen} chars`)
    if (p.descLen > DESC_MAX) add('WARN', 'description-long', p, `description ${p.descLen} chars (target <= ${DESC_MAX})`)
    if (p.descLen && p.descLen < DESC_MIN) add('WARN', 'description-short', p, `description ${p.descLen} chars`)
    if (p.levelJumps.length) add('WARN', 'heading-jump', p, p.levelJumps.join('; '))
    if (p.hiddenHeadings) add('WARN', 'heading-hidden', p, `${p.hiddenHeadings} hidden heading(s)`)
    if (p.headings[0] && p.headings[0].level !== 1 && p.h1Count) add('WARN', 'heading-first', p, `first heading is h${p.headings[0].level}, not the H1`)
  }
  /* duplicates across indexable pages of ONE locale (translated equivalents live in different locales and are not compared) */
  for (const key of ['title', 'description', 'h1text']) {
    const groups = new Map()
    for (const p of pages.filter((x) => x.indexable && selfCanonical(x))) {
      const v = key === 'h1text' ? p.h1[0] : p[key]
      if (!v) continue
      const k = `${p.locale}|${v}`
      groups.set(k, [...(groups.get(k) || []), p])
    }
    for (const [k, list] of groups) if (list.length > 1) for (const p of list) add('WARN', `duplicate-${key}`, p, `same ${key} as ${list.filter((x) => x !== p).map((x) => x.url).join(', ')}`)
  }
  return out
}

/* A page that canonicalises to ANOTHER URL (e.g. /case-studies -> /case-studies/graspo) is a declared duplicate: it is expected to repeat that page's metadata. */
const selfCanonical = (p) => !p.canonical || p.canonical.replace(/^https:\/\/www\.convrt\.studio/, '').replace(/(.)\/$/, '$1') === p.url

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
export function toCsv(pages) {
  const cols = ['url', 'locale', 'indexable', 'robots', 'lang', 'titleCount', 'titleLen', 'title', 'descCount', 'descLen', 'description', 'h1Count', 'h1', 'headingCount', 'emptyHeadings', 'levelJumps', 'canonical']
  return [cols.join(','), ...pages.map((p) => cols.map((c) => csvCell(Array.isArray(p[c]) ? p[c].join(' | ') : p[c])).join(','))].join('\n')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!fs.existsSync(DIST)) { console.error(`${DIST} not found: run \`npm run build\` first`); process.exit(2) }
  const pages = auditDist(DIST)
  const list = problems(pages)
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ dist: DIST, pages, problems: list }, null, 1))
  if (arg('--csv')) fs.writeFileSync(arg('--csv'), toCsv(pages))
  const by = {}
  for (const i of list) by[`${i.level} ${i.code}`] = (by[`${i.level} ${i.code}`] || 0) + 1
  const perLocale = {}
  for (const p of pages) perLocale[p.locale] = (perLocale[p.locale] || 0) + 1
  console.log(`pages ${pages.length} (indexable ${pages.filter((p) => p.indexable).length}); per locale`, perLocale)
  console.log(Object.keys(by).length ? by : 'no problems')
  if (process.argv.includes('--verbose')) for (const i of list) console.log(`${i.level} ${i.code} ${i.url} ${i.msg}`)
  process.exit(list.some((i) => i.level === 'ERROR') ? 1 : 0)
}
