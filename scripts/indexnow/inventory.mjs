/* Reads a production build (dist/) and describes every prerendered page: what search engines would see.
   Pure functions plus one directory reader. Used for (1) classifying routes, (2) building the content-fingerprint manifest
   that change detection compares between deployments (manifest.mjs), (3) the sitemap reconciliation report. */

import fs from 'node:fs'
import path from 'node:path'
import { parseHtml, walk, find, rawText, squish } from './html.mjs'
import { SITE_URL } from './config.mjs'

const SKIP_TEXT = new Set(['script', 'style', 'noscript', 'template', 'svg', 'head'])
const BLOCK = new Set(['address', 'article', 'aside', 'blockquote', 'body', 'button', 'caption', 'dd', 'details', 'dialog', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'option', 'p', 'pre', 'section', 'summary', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'ul', 'br', 'label', 'select', 'textarea'])
const CHROME = new Set(['header', 'nav', 'footer'])
const HEADING = /^h[1-6]$/

/* '/assets/index-AbC123xy.js' → '/assets/index.js' (a content-hashed build file), and the query string goes. */
export const normalizeSrc = (src = '') => {
  const s = src.split(/[?#]/)[0]
  return s.startsWith('/assets/') ? s.replace(/-[A-Za-z0-9_-]{6,12}(\.[a-z0-9]+)$/i, '$1') : s
}

/* Canonical JSON: sorted keys, so a re-ordered object is not a change. */
const stable = (v) => (Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v)

const attr = (n, k) => squish(n.attrs?.[k] ?? '')

export function extractPage(html) {
  const doc = parseHtml(html)
  const metaOf = (sel) => find(doc, (n) => n.tag === 'meta' && (n.attrs.name === sel || n.attrs.property === sel))[0]?.attrs.content?.trim() ?? ''
  const links = find(doc, (n) => n.tag === 'link')
  const htmlEl = find(doc, (n) => n.tag === 'html')[0]
  const titleEl = find(doc, (n) => n.tag === 'title')[0]

  const page = {
    lang: htmlEl?.attrs.lang ?? 'en',
    dir: htmlEl?.attrs.dir ?? 'ltr',
    title: titleEl ? squish(rawText(titleEl)) : '',
    description: metaOf('description'),
    robots: metaOf('robots').toLowerCase().replace(/\s+/g, ''),
    canonical: links.find((l) => l.attrs.rel === 'canonical')?.attrs.href ?? '',
    hreflang: links.filter((l) => l.attrs.rel === 'alternate' && l.attrs.hreflang).map((l) => `${l.attrs.hreflang}=${l.attrs.href}`).sort(),
    social: ['og:title', 'og:description', 'og:image', 'og:image:alt', 'og:type', 'og:locale', 'twitter:card', 'twitter:image:alt'].map((k) => `${k}=${metaOf(k)}`),
    headings: [],
    text: [],
    media: [],
    jsonld: [],
    /* True when the page has a non-empty <h1> anywhere in the body. Not part of any fingerprint: only the real-content gate reads it. A blog article keeps its
       <h1> inside the article's own <header>, which the walk below treats as site chrome, so `headings` alone never shows it. */
    h1: false,
  }

  for (const s of find(doc, (n) => n.tag === 'script' && n.attrs.type === 'application/ld+json')) {
    try {
      const data = JSON.parse(rawText(s))
      const nodes = Array.isArray(data) ? data : data['@graph'] ?? [data]
      for (const n of nodes) page.jsonld.push(JSON.stringify(stable(n)))
    } catch {
      page.jsonld.push(`unparseable:${rawText(s).length}`)
    }
  }

  // Body: visible text in block-sized units, headings, and media/accessibility attributes. Header, nav and footer are site chrome and are ignored here.
  const body = find(doc, (n) => n.tag === 'body')[0]
  let buf = []
  // Text nodes are joined exactly as a browser does, with nothing between them. A separator here would put a space where an inline element starts or ends
  // ("pricing." vs "<a>pricing</a>."), so linking existing words would look like a rewritten paragraph (24 Dec 2026).
  const flush = () => {
    const t = squish(buf.join(''))
    if (t) page.text.push(t)
    buf = []
  }
  const mediaUnit = (n) => {
    const t = n.tag
    const label = attr(n, 'aria-label')
    const title = attr(n, 'title')
    if (t === 'img') return `img|alt=${attr(n, 'alt')}|src=${normalizeSrc(n.attrs.src)}`
    if (t === 'video') return `video|label=${label}|title=${title}|poster=${normalizeSrc(n.attrs.poster)}|src=${normalizeSrc(n.attrs.src)}`
    if (t === 'source') return `source|src=${normalizeSrc(n.attrs.src)}`
    if (t === 'track') return `track|src=${normalizeSrc(n.attrs.src)}|label=${attr(n, 'label')}|lang=${attr(n, 'srclang')}`
    if (t === 'iframe') return `iframe|title=${title}|src=${normalizeSrc(n.attrs.src)}`
    if (n.attrs.role === 'img' && label) return `role-img|label=${label}`
    if (label || title) return `${t}|label=${label}|title=${title}`
    return null
  }
  const visit = (node, chrome) => {
    if (node.text !== undefined) {
      if (!chrome) buf.push(node.text)
      return
    }
    const t = node.tag
    if (SKIP_TEXT.has(t)) return
    const inChrome = chrome || CHROME.has(t)
    if (t === 'h1' && !page.h1 && squish(rawText(node))) page.h1 = true
    if (!inChrome) {
      const mu = mediaUnit(node)
      if (mu) page.media.push(mu)
    }
    if (HEADING.test(t) && !inChrome) {
      flush()
      const text = squish(rawText(node))
      if (text) page.headings.push(`${t}:${text}`)
      return
    }
    const block = BLOCK.has(t)
    if (block) flush()
    for (const c of node.children) visit(c, inChrome)
    if (block) flush()
  }
  if (body) visit(body, false)
  flush()
  return page
}

/* dist/es/pricing/index.html → '/es/pricing'; dist/index.html → '/'. Keys never carry a trailing slash (except the root). */
export const routeKeyFromFile = (rel) => {
  const dir = rel.replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '')
  return dir ? `/${dir}` : '/'
}
export const urlKey = (u) => {
  const p = u.startsWith('http') ? new URL(u).pathname : u
  return p.length > 1 ? p.replace(/\/+$/, '') : '/'
}

/* vercel.json: redirect rules and X-Robots-Tag noindex header rules. A rule's source is a plain path or `<prefix>/:path*`. */
export function readVercelRules(vercelJsonPath) {
  if (!vercelJsonPath || !fs.existsSync(vercelJsonPath)) return { redirects: [], noindexSources: [] }
  const cfg = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf8'))
  // Only unconditional path-to-path rules: a rule with a `has`/`missing` condition (host apex redirect, `?case=elyon` legacy query) does not retire a page.
  const redirects = (cfg.redirects ?? []).filter((r) => !/[:*()]/.test(r.source) && !r.has && !r.missing).map((r) => ({ source: r.source, destination: r.destination, permanent: Boolean(r.permanent) || r.statusCode === 301 || r.statusCode === 308 }))
  const noindexSources = (cfg.headers ?? []).filter((h) => !h.has && !h.missing && (h.headers ?? []).some((x) => x.key.toLowerCase() === 'x-robots-tag' && /noindex/i.test(x.value))).map((h) => h.source)
  return { redirects, noindexSources }
}
/* Vercel source pattern → RegExp: `/x/:path*`, `/:lang(es|fr|ar)/x` and plain paths. */
const sourceRegex = (src) =>
  new RegExp(`^${src.replace(/\/:path\*$/, '(?:/.*)?').replace(/:\w+\(([^)]*)\)/g, '(?:$1)').replace(/\(\.\*\)/g, '.*')}$`)
export const headerNoindex = (key, sources) => sources.some((s) => sourceRegex(s).test(key))

export function listPages(distDir) {
  const out = []
  const walkDir = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name)
      if (e.isDirectory()) walkDir(full)
      else if (e.name === 'index.html' || (dir === distDir && e.name === '404.html')) out.push(path.relative(distDir, full))
    }
  }
  walkDir(distDir)
  return out.sort()
}

/* Every page → { key, file, kind, url, ...extractPage }.
   kind: 'indexable' (200, no noindex, canonical = itself) | 'noindex' | 'alternate' (canonical points elsewhere) | 'notfound' (404.html). */
export function readInventory(distDir, { vercelJson } = {}) {
  const rules = readVercelRules(vercelJson)
  const pages = {}
  for (const rel of listPages(distDir)) {
    const html = fs.readFileSync(path.join(distDir, rel), 'utf8')
    const p = extractPage(html)
    if (rel === '404.html') {
      pages['/404'] = { key: '/404', file: rel, kind: 'notfound', url: '', ...p }
      continue
    }
    const key = routeKeyFromFile(rel)
    const hdrNoindex = headerNoindex(key, rules.noindexSources)
    const noindex = p.robots.includes('noindex') || hdrNoindex
    const selfCanonical = p.canonical && urlKey(p.canonical) === key && p.canonical.startsWith(`${SITE_URL}/`)
    const kind = noindex ? 'noindex' : !p.canonical ? 'noindex' : selfCanonical ? 'indexable' : 'alternate'
    pages[key] = { key, file: rel, kind, url: p.canonical, headerNoindex: hdrNoindex, ...p }
  }
  return { pages, redirects: rules.redirects }
}

export function readSitemaps(distDir) {
  const out = {}
  for (const f of fs.readdirSync(distDir).filter((n) => /^sitemap.*\.xml$/.test(n))) {
    out[f] = [...fs.readFileSync(path.join(distDir, f), 'utf8').matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  }
  return out
}
