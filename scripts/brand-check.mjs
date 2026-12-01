#!/usr/bin/env node
/* BRAND NAME CHECK. The only approved public name of the business is "CONVRT Studio" (src/brand.js, docs/brand-name.md).
   This finds every place that refers to the business by an incorrect form:
       CONVRT (alone)   Convrt   Convrt Studio   CONVRT STUDIO   convrt studio   convrt (alone)

   Two scans, both read-only:
   • SOURCE  the public-facing strings of the site: every string / template / JSX text of src/** and api/** (comments and identifiers are NOT scanned, so code
             names such as CONVRT_STATS never count), the blog articles (src/content/blog/**.md), index.html and public/robots.txt.
   • DIST    the built site (`npm run build` first): the text, the alt / title / aria-label / content / placeholder attributes and the JSON-LD of every page.

   Technical tokens are never brand references and are skipped by rule: a lowercase `convrt` that is glued to . _ - @ / : (the domain convrt.studio, storage keys such as
   convrt_language, @convrtcreativestudio, slugs and anchors). Everything else must be listed in ALLOW below, each entry with the reason it is not the business name.

   Usage:   node scripts/brand-check.mjs [--dist dist] [--no-source] [--no-dist] [--json]        exit code 1 when a problem is found. */

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
export const BRAND = 'CONVRT Studio'

/* THE ALLOW-LIST. Each rule says where a non-conforming spelling is legitimate and why. Keep it short: a new entry needs a reason in docs/brand-name.md. */
export const ALLOW = [
  { id: 'rolling-headline-word', why: 'The hero headlines end in a rolling verb ("Made to convrt.", a pun on "convert"); it is a word of the headline, not the business name. Source: the `words: [...]` lists; built pages: the .ugc-reel element.',
    source: (file, ctx) => /^'convrt'$/.test(ctx.trim()) && /(UgcHero\.jsx|organicSocialPage\.js|spokespersonPage\.js)$/.test(file) },
  { id: 'production-flag', why: "portfolio.js marks a video produced through the business with the data value `production: 'convrt'` (never displayed).",
    source: (file, ctx) => /(portfolio|structuredData)\.js$/.test(file) && /'convrt'/.test(ctx) },
  { id: 'download-filename', why: 'The signed-agreement download is named CONVRT-creator-agreement-<id>.html (a file name, not copy).',
    source: (file, ctx) => file.endsWith('api/_lib/creator/service.js') && /CONVRT-creator-agreement-/.test(ctx) },
  { id: 'legacy-anchor-derivation', why: 'src/lib/blog/markdown.js derives the OLD heading fragment (the id a heading had with the short name) so links shared before the brand standardisation keep working; the short name is data there, never shown.',
    source: (file, ctx) => file.endsWith('src/lib/blog/markdown.js') && /^'CONVRT'$/.test(ctx.trim()) },
  { id: 'immutable-consent-wording', why: 'Marketing-consent versions v1 and v2 are immutable records of the exact words earlier visitors saw (src/content/marketingConsent.js); v3, the current one, uses the full name.',
    source: (file, ctx) => file.endsWith('src/content/marketingConsent.js') && /from CONVRT[.]/.test(ctx) },
]

/* VISUAL WORDMARKS are not text and are never scanned: public/convrt-logo.svg, public/favicon.svg, apple-touch-icon.png, public/og/*.png and the Logo component (an SVG of paths) keep
   the artwork as designed (owner decision 2026-12-01: logo, favicon, share images and client video assets stay unchanged). URLs, e-mail addresses, handles, storage keys and slugs are technical
   tokens (see below). The approved SLOGAN "Made to convrt." is an intentional play on "convert" and is exempt wherever it is written, not only in the rolling headline word. */
export const NOT_SCANNED_ASSETS = ['public/convrt-logo.svg', 'public/favicon.svg', 'public/apple-touch-icon.png', 'public/og/*.png', 'src/components/Logo.jsx (SVG paths)', 'client video / poster artwork']
export const SLOGAN = /\bMade to convrt(?!\w)/i

/* ───────── detection ───────── */
const WORD = /(?<![\w@./:\\-])(CONVRT|Convrt|convrt)(?!\w)/g

/** Incorrect brand references in a piece of text: [{ form, index, text, kind }]. */
export function incorrectReferences(text) {
  const found = []
  for (const m of text.matchAll(WORD)) {
    const form = m[1]
    const i = m.index
    const after = text.slice(i + form.length)
    const before = text.slice(0, i)
    if (form === 'CONVRT') {
      if (/^\s+Studio(?!\w)/.test(after)) continue // the approved name
      found.push({ form, index: i, kind: /^\s+STUDIO(?!\w)/i.test(after) ? 'wrong-case' : 'short-name' })
      continue
    }
    if (form === 'convrt') {
      // glued to . _ - @ / : on either side = a technical token (domain, key, handle, slug)
      if (/^[._\-@/:]/.test(after) || /[._\-@/:]$/.test(before)) continue
      if (/\bMade to $/i.test(before)) continue // the approved slogan "Made to convrt."; see SLOGAN
      found.push({ form, index: i, kind: /^\s+studio(?!\w)/i.test(after) ? 'wrong-case' : 'lowercase' })
      continue
    }
    // "Convrt" in any context (Convrt.studio, Convrt Studio, ...) is an incorrect capitalisation
    found.push({ form, index: i, kind: 'wrong-case' })
  }
  // CONVRT studio / CONVRT STUDIO that the loop above reports as wrong-case via lookahead is covered; also catch "convrt STUDIO" style mixes
  return found
}

const lineOf = (text, i) => text.slice(0, i).split('\n').length
const snippet = (text, i, len) => text.slice(Math.max(0, i - 40), i + len + 40).replace(/\s+/g, ' ')

/* ───────── source scan ───────── */
function sourceFiles() {
  const out = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.(jsx?|mjs)$/.test(e.name) || /\.md$/.test(e.name)) out.push(p)
    }
  }
  for (const d of ['src', 'api']) walk(path.join(ROOT, d))
  for (const f of ['index.html', 'public/robots.txt']) out.push(path.join(ROOT, f))
  return out.map((p) => path.relative(ROOT, p).replace(/\\/g, '/'))
}

let babelParse
function parser() {
  if (babelParse === undefined) {
    try { babelParse = createRequire(import.meta.url)('@babel/parser').parse } catch { babelParse = null }
  }
  return babelParse
}

/** The text segments of a source file that people can read: string / template / JSX-text tokens of JS, the whole text of anything else. */
export function publicSegments(file, src) {
  if (/\.(jsx?|mjs)$/.test(file)) {
    const parse = parser()
    if (!parse) throw new Error('@babel/parser is needed to scan source files (it ships with @vitejs/plugin-react)')
    const ast = parse(src, { sourceType: 'module', plugins: ['jsx'], tokens: true, errorRecovery: true })
    return ast.tokens.filter((t) => ['string', 'template', 'jsxText'].includes(t.type && t.type.label)).map((t) => ({ start: t.start, text: src.slice(t.start, t.end) }))
  }
  if (file === 'index.html') return [{ start: 0, text: src.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length)) }]
  if (file === 'public/robots.txt') return [{ start: 0, text: src.replace(/^#.*$/gm, '') }] // a robots.txt comment is for crawlers' authors, not copy
  return [{ start: 0, text: src.replace(/^\s*#.*$/gm, (c) => ' '.repeat(c.length)) }] // blog markdown: front matter and body (template comments skipped)
}

export function scanSource() {
  const problems = []
  const allowed = []
  for (const file of sourceFiles()) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8')
    for (const seg of publicSegments(file, src)) {
      for (const hit of incorrectReferences(seg.text)) {
        const pos = seg.start + hit.index
        const rule = ALLOW.find((a) => a.source(file, seg.text.slice(Math.max(0, hit.index - 60), hit.index + hit.form.length + 40)))
        const rec = { file, line: lineOf(src, pos), form: hit.form, kind: hit.kind, snippet: snippet(src, pos, hit.form.length) }
        if (rule) allowed.push({ ...rec, allow: rule.id })
        else problems.push(rec)
      }
    }
  }
  return { problems, allowed }
}

/* ───────── dist scan ───────── */
const ATTRS = ['alt', 'title', 'aria-label', 'aria-description', 'content', 'placeholder', 'value']

/** Removes the rolling headline word element (<span class="ugc-reel ...">...</span>, nested spans balanced). */
export function withoutRollingWord(html) {
  let out = html
  for (;;) {
    const start = out.indexOf('<span class="ugc-reel')
    if (start < 0) return out
    let depth = 0
    let i = start
    const re = /<(\/?)span\b[^>]*>/g
    re.lastIndex = start
    let m
    let end = -1
    while ((m = re.exec(out))) {
      depth += m[1] ? -1 : 1
      if (depth === 0) { end = m.index + m[0].length; break }
    }
    if (end < 0) return out.slice(0, start)
    out = out.slice(0, start) + ' ' + out.slice(end)
  }
}

/** Everything a visitor or a crawler reads on a built page, as plain text: element text, the readable attributes, and the JSON-LD. */
export function readableText(html) {
  let h = withoutRollingWord(html)
  const ld = [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  h = h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, '')
  const attrs = []
  for (const m of h.matchAll(new RegExp(`\\s(${ATTRS.join('|')})="([^"]*)"`, 'g'))) attrs.push(m[2])
  const text = h.replace(/<[^>]+>/g, ' ')
  const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  return decode([text, ...attrs, ...ld].join('\n'))
}

function walkHtml(dir) {
  const out = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.(html|txt|xml)$/.test(e.name)) out.push(p)
    }
  }
  walk(dir)
  return out
}

export function scanDist(dist = path.join(ROOT, 'dist')) {
  const problems = []
  for (const f of walkHtml(dist)) {
    const rel = path.relative(dist, f).replace(/\\/g, '/')
    const raw = fs.readFileSync(f, 'utf8')
    const text = (f.endsWith('.html') ? readableText(raw) : raw.replace(/^#.*$/gm, '')).replace(/https?:\/\/[^\s"'<>)]+/g, ' ').replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, ' ')
    for (const hit of incorrectReferences(text)) problems.push({ file: rel, form: hit.form, kind: hit.kind, snippet: snippet(text, hit.index, hit.form.length) })
  }
  return { problems }
}

/* ───────── CLI ───────── */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const distArg = args.indexOf('--dist')
  const dist = distArg > -1 ? path.resolve(args[distArg + 1]) : path.join(ROOT, 'dist')
  const result = { source: null, dist: null }
  if (!args.includes('--no-source')) result.source = scanSource()
  if (!args.includes('--no-dist')) {
    if (!fs.existsSync(dist)) { console.error(`dist not found at ${dist}: run \`npm run build\` first, or pass --no-dist`); process.exit(2) }
    result.dist = scanDist(dist)
  }
  if (args.includes('--json')) console.log(JSON.stringify(result, null, 2))
  else {
    for (const [label, r] of Object.entries(result)) {
      if (!r) continue
      console.log(`${label}: ${r.problems.length} incorrect reference(s)${r.allowed ? `, ${r.allowed.length} allow-listed` : ''}`)
      for (const p of r.problems.slice(0, 200)) console.log(`  [${p.kind}] ${p.file}${p.line ? ':' + p.line : ''}  …${p.snippet}…`)
    }
  }
  const bad = (result.source?.problems.length ?? 0) + (result.dist?.problems.length ?? 0)
  process.exit(bad ? 1 : 0)
}
