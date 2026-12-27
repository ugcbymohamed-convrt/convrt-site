/* Content fingerprints. A manifest says, for every prerendered page, WHAT a search engine could index (title, description, canonical, robots, hreflang,
   social tags, headings, visible text, image alt text / video labels, JSON-LD) as short hashes, one per component, so a later build can be compared
   with it. Nothing in it depends on build time, deployment ids, hashed asset names, scripts, analytics or CSS, so a rebuild of the same content gives
   byte-identical output and a refactor with no public change gives no difference.

   Shared blocks. A block of text, a media item or a JSON-LD node that appears unchanged on `sharedMinPages` or more pages of the same language (the
   final call-to-action, the Organization schema, a cookie notice...) is a shared component. Editing one is a change to the site, not to a page, so
   it is excluded from each page's own fingerprint and recorded only as a count (`shared`). Nav, header and footer are excluded before that. This is
   what keeps a footer or dictionary tweak from re-submitting dozens of URLs. */

import crypto from 'node:crypto'
import { LIMITS } from './config.mjs'

export const MANIFEST_VERSION = 1
/* The fingerprint FORMAT. Bump it whenever buildManifest or the diff rules change what a fingerprint means: the automatic run then rebuilds the saved
   baseline's commit with the current code (scripts/indexnow/reference.mjs) instead of comparing two incompatible formats, which is what once produced
   false "updated" pages. 2 = `full` fingerprint (Day3, 4 Dec 2026). A manifest saved before this field existed counts as outdated.
   3 = inline markup adds no whitespace to the visible text (24 Dec 2026).
   4 = omit verified automatically filled related cards from change fingerprints; keep curated links and the full live integrity check. */
export const DETECTOR_VERSION = 4
export const COMPONENTS = ['title', 'description', 'canonical', 'robots', 'hreflang', 'social', 'headings', 'text', 'media', 'jsonld', 'curatedRelated']

export const hash = (v) => crypto.createHash('sha256').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex').slice(0, 16)

export function buildManifest({ pages, redirects = [] }, { sharedMinPages = LIMITS.sharedMinPages } = {}) {
  // How many pages of each language carry each unit?
  const freq = new Map()
  const detectorPage = (p) => p.changeContent ? { ...p, ...p.changeContent } : p
  const unitKeys = (p) => {
    const visible = detectorPage(p)
    return [['headings', visible.headings], ['text', visible.text], ['media', visible.media], ['jsonld', visible.jsonld]]
  }
  const counted = Object.values(pages).filter((p) => p.kind !== 'notfound')
  for (const p of counted) {
    for (const [kind, units] of unitKeys(p)) {
      for (const u of new Set(units)) {
        const k = `${p.lang}|${kind}|${u}`
        freq.set(k, (freq.get(k) ?? 0) + 1)
      }
    }
  }
  const out = {}
  for (const p of counted) {
    const own = {}
    let sharedCount = 0
    const sharedUnits = []
    for (const [kind, units] of unitKeys(p)) {
      own[kind] = []
      for (const u of units) {
        if ((freq.get(`${p.lang}|${kind}|${u}`) ?? 0) >= sharedMinPages) { sharedCount++; sharedUnits.push(`${kind}|${u}`) }
        else own[kind].push(u)
      }
    }
    out[p.key] = {
      kind: p.kind,
      url: p.url,
      lang: p.lang,
      c: {
        title: hash(p.title),
        description: hash(p.description),
        canonical: hash(p.canonical),
        robots: hash(`${p.robots}|${p.headerNoindex ? 'header-noindex' : ''}`),
        hreflang: hash(p.hreflang),
        social: hash(p.social),
        headings: hash(own.headings),
        text: hash(own.text),
        media: hash(own.media),
        jsonld: hash(own.jsonld),
        curatedRelated: hash(p.curatedRelated ?? null),
      },
      shared: { n: sharedCount, h: hash(sharedUnits.sort()) },
      // All detector-visible content, shared blocks included (not auto-filled related cards). A page whose own parts changed only because a block crossed the sharedMinPages line
      // (other pages started or stopped carrying it) keeps the same `full`, and is therefore NOT a change to that page (see diff.mjs).
      full: hash([fullFingerprint(detectorPage(p)), p.curatedRelated ?? null]),
    }
  }
  return {
    version: MANIFEST_VERSION,
    detector: DETECTOR_VERSION,
    pages: Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1))),
    redirects: Object.fromEntries(redirects.map((r) => [r.source, r.destination])),
  }
}

/* One hash over everything a page shows to a crawler (shared blocks included): what the live-site check compares, page against page. */
export const fullFingerprint = (p) => hash([p.title, p.description, p.canonical, p.robots, p.hreflang, p.social, p.headings, p.text, p.media, p.jsonld])
