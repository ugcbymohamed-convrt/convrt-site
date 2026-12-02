// Run with: node --test tests/brand-consistency.test.mjs
// BRAND NAME GUARD. The only approved public name is "CONVRT Studio" (src/brand.js, docs/brand-name.md): never "CONVRT" alone, "Convrt", "CONVRT STUDIO", "convrt studio".
//   • the detector itself, on synthetic text (what counts as an incorrect reference, and the technical tokens it must leave alone)
//   • SOURCE: every public string of src/** and api/**, the blog articles, index.html (scripts/brand-check.mjs; its ALLOW list is the documented exceptions)
//   • DIST: a real production build, every page in all four locales: visible text, alt / title / aria-label / content attributes and JSON-LD
//   • structured data and share tags carry the exact name, with one Organization @id across languages
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { incorrectReferences, scanSource, scanDist, ALLOW, readableText } from '../scripts/brand-check.mjs'
import { BRAND_NAME } from '../src/brand.js'
import { BRAND } from '../src/seo/businessKnowledge.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const kinds = (text) => incorrectReferences(text).map((h) => `${h.form}:${h.kind}`)

// ── the detector ────────────────────────────────────────────────────────────────────────────
test('detector: the approved name passes, every shortened or re-cased form is caught', () => {
  assert.deepEqual(kinds('Welcome to CONVRT Studio. CONVRT Studio’s team, at CONVRT Studio, بـ CONVRT Studio.'), [])
  assert.deepEqual(kinds('CONVRT is a studio'), ['CONVRT:short-name'])
  assert.deepEqual(kinds('CONVRT’s approach'), ['CONVRT:short-name'])
  assert.deepEqual(kinds('Our CONVRT-produced videos'), ['CONVRT:short-name'])
  assert.deepEqual(kinds('Contact CONVRT.'), ['CONVRT:short-name'])
  assert.deepEqual(kinds('CONVRT STUDIO'), ['CONVRT:wrong-case'])
  assert.deepEqual(kinds('Convrt Studio'), ['Convrt:wrong-case'])
  assert.deepEqual(kinds('Convrt.studio'), ['Convrt:wrong-case'])
  assert.deepEqual(kinds('convrt studio'), ['convrt:wrong-case'])
  assert.deepEqual(kinds('about convrt today'), ['convrt:lowercase'])
  assert.deepEqual(kinds('CONVRT  Studio'), [], 'extra white space between the words is still the name')
})

test('detector: technical tokens are not brand references (domain, e-mail, storage keys, handles, slugs, identifiers)', () => {
  const ok = ['www.convrt.studio', 'mohamed@convrt.studio', 'https://www.instagram.com/convrtcreativestudio/', '@convrtcreativestudio', 'convrt_language', 'convrt:open-consent', '/og/convrt-og.png', '#ugc-convrt-studio', 'CONVRT_STATS.videos']
  for (const t of ok) assert.deepEqual(kinds(`See ${t} now`), [], t)
})

test('every allow-list entry carries its reason', () => {
  assert.ok(ALLOW.length >= 3)
  for (const a of ALLOW) assert.ok(a.id && a.why && a.why.length > 30 && typeof a.source === 'function', a.id)
})

// ── source ──────────────────────────────────────────────────────────────────────────────────
test('source: no public string, template, JSX text, blog article or index.html calls the business anything but "CONVRT Studio"', () => {
  const { problems, allowed } = scanSource()
  assert.deepEqual(problems, [], problems.map((p) => `${p.file}:${p.line} [${p.kind}] ${p.snippet}`).join('\n'))
  // the exceptions are exactly the documented ones and nothing else
  assert.deepEqual([...new Set(allowed.map((a) => a.allow))].sort(), ['download-filename', 'immutable-consent-wording', 'legacy-anchor-derivation', 'production-flag', 'rolling-headline-word'])
})

test('the shared constant is the one name: BRAND_NAME, BRAND.name, and no short alias', () => {
  assert.equal(BRAND_NAME, 'CONVRT Studio')
  assert.equal(BRAND.name, BRAND_NAME)
  assert.equal('shortName' in BRAND, false, 'no standalone alias of the brand')
  assert.match(read('src/lib/headSpec.js'), /og:site_name', BRAND_NAME\)/)
})

test('the permanent rule is in CLAUDE.md and in the content, localisation, SEO and blog guides', () => {
  const rule = 'Always refer to the business as CONVRT Studio. Never shorten the brand name to CONVRT or change its capitalisation. This applies to every locale, all website content, metadata, structured data, blog articles and future marketing materials.'
  for (const f of ['CLAUDE.md', 'docs/brand-name.md', 'docs/blog-publishing.md', 'docs/multilingual-architecture.md', 'docs/seo-metadata-headings.md', 'docs/business-knowledge-and-structured-data.md']) {
    assert.ok(read(f).includes(rule), `${f} states the rule verbatim`)
  }
})

// ── the built site ──────────────────────────────────────────────────────────────────────────
let tmp, dist
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'convrt-brand-'))
  dist = path.join(tmp, 'dist')
  const pub = path.join(tmp, 'public')
  fs.mkdirSync(pub)
  fs.cpSync(path.join(ROOT, 'public', 'fonts'), path.join(pub, 'fonts'), { recursive: true })
  await build({ root: ROOT, logLevel: 'silent', publicDir: pub, build: { outDir: dist, emptyOutDir: true } })
})
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }) })

const pagesOf = () => {
  const out = []
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name === 'index.html') out.push(p) } }
  walk(dist)
  return out.map((f) => ({ file: path.relative(dist, f), html: fs.readFileSync(f, 'utf8') }))
}
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
const nodes = (blocks) => blocks.flatMap((b) => (Array.isArray(b['@graph']) ? b['@graph'] : [b]))
const metaOf = (html, key) => (html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`)) || [])[1]

test('dist: every page of every locale is free of incorrect brand references (text, attributes, JSON-LD)', () => {
  const { problems } = scanDist(dist)
  assert.deepEqual(problems, [], problems.slice(0, 20).map((p) => `${p.file} [${p.kind}] ${p.snippet}`).join('\n'))
  assert.ok(pagesOf().length >= 85, 'all pages were scanned')
})

test('dist: the rolling headline verb is the only lowercase "convrt" in a headline (excluded from the scan) and each such page keeps ONE H1', () => {
  const pages = pagesOf().filter((x) => /ugc-video-agency|spokesperson|social-media/.test(x.file))
  assert.ok(pages.length >= 8)
  for (const p of pages) {
    assert.equal((p.html.match(/<h1[\s>]/g) || []).length, 1, p.file)
    assert.deepEqual(incorrectReferences(readableText(p.html).replace(/https?:\/\/\S+/g, ' ')), [], p.file)
  }
})

test('structured data: Organization and WebSite are named exactly "CONVRT Studio", with one @id in every locale and no standalone alias', () => {
  const orgIds = new Set()
  let orgs = 0
  let sites = 0
  for (const p of pagesOf()) {
    for (const n of nodes(jsonLd(p.html))) {
      const types = [].concat(n['@type'])
      if (types.includes('Organization')) {
        orgs += 1
        orgIds.add(n['@id'])
        assert.equal(n.name, 'CONVRT Studio', `${p.file}: Organization.name`)
        assert.ok(!('alternateName' in n) || ![].concat(n.alternateName).includes('CONVRT'), `${p.file}: no CONVRT alias`)
      }
      if (types.includes('WebSite')) { sites += 1; assert.equal(n.name, 'CONVRT Studio', `${p.file}: WebSite.name`) }
      if (n.publisher && n.publisher.name) assert.equal(n.publisher.name, 'CONVRT Studio', `${p.file}: publisher`)
      if (n.provider && n.provider.name) assert.equal(n.provider.name, 'CONVRT Studio', `${p.file}: provider`)
    }
  }
  assert.ok(orgs > 20 && sites >= 1, `organizations ${orgs}, sites ${sites}`)
  assert.deepEqual([...orgIds], ['https://www.convrt.studio/#organization'], 'one Organization @id across every locale')
})

test('share tags: og:site_name is "CONVRT Studio" on every page and twitter titles never name the short brand', () => {
  for (const p of pagesOf()) {
    const site = metaOf(p.html, 'og:site_name')
    if (site !== undefined) assert.equal(site, 'CONVRT Studio', p.file)
    assert.ok(metaOf(p.html, 'og:title') && !/(^|\W)CONVRT(?! Studio)/.test(metaOf(p.html, 'og:title')), p.file)
  }
  assert.match(read('index.html'), /og:site_name" content="CONVRT Studio"/)
})

test('canonical, hreflang and the sitemap are untouched by the rename (canonical domain, slugs)', () => {
  const sm = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8')
  assert.ok(/<loc>https:\/\/www\.convrt\.studio\/<\/loc>/.test(sm))
  for (const p of pagesOf()) {
    const c = (p.html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1]
    if (c) assert.ok(c.startsWith('https://www.convrt.studio'), `${p.file}: ${c}`)
  }
})

// ── owner decisions 2026-12-01 ──────────────────────────────────────────────────────────────
test('dist: the pricing guide still answers to the OLD heading fragment as well as the new one', () => {
  const page = pagesOf().find((p) => p.file === path.join('blog', 'how-much-does-a-ugc-video-cost', 'index.html'))
  assert.ok(page, 'the English pricing guide is built')
  assert.match(page.html, /<h2 id="what-does-convrt-studio-charge-for-ugc-ad-production"/, 'new id on the heading')
  assert.match(page.html, /<span id="what-does-convrt-charge-for-ugc-ad-production"/, 'old id kept as an anchor')
  const ids = [...page.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, ids.length, 'ids stay unique')
})

test('dist: client names are never cut from case-study titles (Elyon Dubai in every locale)', () => {
  const want = { 'case-studies/elyon': /Elyon Dubai/, 'es/case-studies/elyon': /Elyon Dubai/, 'fr/case-studies/elyon': /Elyon Dubai/, 'ar/case-studies/elyon': /إيليون دبي/ }
  for (const [dir, re] of Object.entries(want)) {
    const page = pagesOf().find((p) => p.file === path.join(...dir.split('/'), 'index.html'))
    assert.ok(page, dir)
    const title = (page.html.match(/<title>([^<]*)<\/title>/) || [])[1]
    assert.match(title, re, `${dir}: ${title}`)
    assert.match(title, / \| CONVRT Studio$/, `${dir}: full brand suffix`)
  }
  const titleOf = (dir) => (pagesOf().find((p) => p.file === path.join(...dir.split('/'), 'index.html')).html.match(/<title>([^<]*)<\/title>/) || [])[1]
  assert.equal(titleOf('case-studies/elyon'), 'Elyon Dubai Case Study: Creator-Led Fragrance Ads | CONVRT Studio', 'English keeps "Creator-Led" (65 characters, documented exception)')
  assert.equal(titleOf('fr/case-studies/elyon'), 'Étude de cas Elyon Dubai : annonces créateurs | CONVRT Studio', 'French uses the natural "annonces" (61 characters, documented exception)')
})
