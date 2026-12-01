// Run with: node --test tests/seo-metadata-headings.test.mjs
// Metadata and heading regression guard (Nov 2026 SEO/GEO metadata + heading audit).
//   • HARD failures: genuine technical errors on any built page (not exactly one <title> or description tag, a missing / multiple / empty H1 on an indexable page, an empty heading, a
//     wrong document language or direction, an absurd title/description length).
//   • Editorial concerns (title > 60, description > 160 characters, heading-level jumps, duplicates inside one locale) are REPORTED as diagnostics, never failures: Google publishes no fixed
//     limit, and a natural, high-quality description must not break the build. The current build has none, so a new one shows up in this output.
// A real production build goes into a temp dir (same as tests/prerender.test.mjs); scripts/seo-audit.mjs is the same checker as a command (`npm run seo:audit`).
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { auditHtml, auditDist, problems, headingsOf } from '../scripts/seo-audit.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')

// ── the checker itself, on synthetic pages ────────────────────────────────────────────────────────
const shell = ({ lang = 'en', title = '<title>A fine page title for a test | CONVRT</title>', desc = '<meta name="description" content="A description long enough to be a sensible one for this synthetic test page, no more." />', body = '<h1>Main</h1>', robots = '' } = {}) =>
  `<!doctype html><html lang="${lang}"><head>${title}${desc}${robots}<link rel="canonical" href="https://www.convrt.studio/x" /></head><body><div id="root">${body}</div></body></html>`
const codes = (html, url = '/x') => problems([auditHtml(url, html)]).filter((i) => i.level === 'ERROR').map((i) => i.code)

test('audit: a clean page has no errors', () => assert.deepEqual(codes(shell()), []))
test('audit: catches a missing, a duplicated and an empty H1', () => {
  assert.ok(codes(shell({ body: '<h2>Only</h2>' })).includes('h1-missing'))
  assert.ok(codes(shell({ body: '<h1>One</h1><h1>Two</h1>' })).includes('h1-multiple'))
  assert.ok(codes(shell({ body: '<h1> <span></span> </h1>' })).includes('h1-empty') || codes(shell({ body: '<h1> <span></span> </h1>' })).includes('heading-empty'))
})
test('audit: catches missing / duplicate title and description tags, wrong language and direction', () => {
  assert.ok(codes(shell({ title: '' })).includes('title-count'))
  assert.ok(codes(shell({ title: '<title>One title here for testing</title><title>Two</title>' })).includes('title-count'))
  assert.ok(codes(shell({ desc: '' })).includes('description-count'))
  assert.ok(codes(shell({ desc: '<meta name="description" content="a" /><meta name="description" content="b" />' })).includes('description-count'))
  assert.ok(codes(shell({ lang: 'en' }), '/es/x').includes('html-lang'))
  assert.ok(codes(shell({ lang: 'ar' }), '/ar/x').includes('html-dir'))
})
test('audit: noindex pages keep their directive and are exempt from the indexable-only rules; heading levels are read in DOM order', () => {
  assert.deepEqual(codes(shell({ body: '<h2>No h1</h2>', robots: '<meta name="robots" content="noindex, follow" />' })), [])
  const h = headingsOf('<h1>A</h1><h3 class="x">B <span>c</span></h3><h2></h2>')
  assert.deepEqual(h.map((x) => [x.level, x.text]), [[1, 'A'], [3, 'B c'], [2, '']])
  assert.deepEqual(auditHtml('/x', shell({ body: '<h1>A</h1><h3>B</h3>' })).levelJumps.length, 1)
})
test('audit: editorial length targets warn, they never error', () => {
  const long = 'x'.repeat(200)
  const out = problems([auditHtml('/x', shell({ desc: `<meta name="description" content="${long}" />` }))])
  assert.ok(out.some((i) => i.level === 'WARN' && i.code === 'description-long'))
  assert.ok(!out.some((i) => i.level === 'ERROR'))
})

// ── the real build ────────────────────────────────────────────────────────────────────────────────
let tmp, pages
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'convrt-seoaudit-'))
  const dist = path.join(tmp, 'dist')
  const pub = path.join(tmp, 'public')
  fs.mkdirSync(pub)
  fs.cpSync(path.join(ROOT, 'public', 'fonts'), path.join(pub, 'fonts'), { recursive: true })
  await build({ root: ROOT, logLevel: 'silent', publicDir: pub, build: { outDir: dist, emptyOutDir: true } })
  pages = auditDist(dist)
})
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }) })

test('every built page (all four locales, indexable or not): no technical metadata or heading error', (t) => {
  assert.ok(pages.length >= 80, `pages discovered: ${pages.length}`)
  const list = problems(pages)
  const errors = list.filter((i) => i.level === 'ERROR')
  assert.deepEqual(errors, [], errors.map((e) => `${e.code} ${e.url}: ${e.msg}`).join('\n'))
  for (const w of list.filter((i) => i.level === 'WARN')) t.diagnostic(`WARN ${w.code} ${w.url}: ${w.msg}`)
  for (const l of ['en', 'es', 'fr', 'ar']) assert.ok(pages.some((p) => p.locale === l && p.indexable), `${l} has indexable pages`)
})

test('indexing directives are preserved: the same pages are noindex as before (utility, offer and creator pages)', () => {
  const noindex = pages.filter((p) => !p.indexable).map((p) => p.url)
  for (const u of ['/project-application', '/referrals', '/risk-free-trial', '/free-hooks', '/creative-growth-roadmap', '/scale', '/creator-admin', '/creator-onboarding', '/blog', '/es/blog', '/fr/blog', '/ar/blog']) assert.ok(noindex.includes(u), `${u} stays noindex`)
  for (const u of ['/', '/pricing', '/ugc-video-agency', '/es/ugc-video-agency', '/fr/pricing', '/ar/about', '/about', '/blog/how-much-does-a-ugc-video-cost']) assert.ok(!noindex.includes(u), `${u} stays indexable`)
})

test('the service and pricing pages keep ONE H1 that names the page; blog articles use the article title as the only H1; blog index cards follow the H1 with no skipped level', () => {
  const by = (u) => pages.find((p) => p.url === u)
  for (const u of ['/', '/ugc-video-agency', '/pricing', '/es/pricing', '/fr/ugc-video-agency', '/ar/saas-video-production']) assert.equal(by(u).h1Count, 1, u)
  assert.equal(by('/blog/how-much-does-a-ugc-video-cost').h1[0], 'How Much Does a UGC Video Cost? A Pricing Guide for Brands')
  for (const u of ['/es/blog', '/fr/blog', '/ar/blog']) assert.deepEqual(by(u).levelJumps, [], `${u}: no h1 → h3 jump`)
})

test('the rolling headline word is drawn by CSS, so the H1 holds one word at every moment of the roll (never "convrt.resonate.")', () => {
  assert.match(read('src/components/ugc/UgcHero.jsx'), /className="ugc-reel-in" data-w=/)
  assert.match(read('src/index.css'), /\.ugc-reel-in::before \{ content: attr\(data-w\); \}/)
  assert.ok(!/<span aria-hidden="true">\{`\$\{ROTATING\[next\]\}/.test(read('src/components/ugc/UgcHero.jsx')), 'the incoming word is no longer a text node')
})

// Brand suffix rules. Site pages (siteSeo.js, the locale seo.js files): "| CONVRT". Blog ARTICLES (front matter `seoTitle`, owner decision 1 Dec 2026): the full name, "| CONVRT Studio".
const IS_BLOG_ARTICLE = /^(\/(es|fr|ar))?\/blog\/[^/]+$/
test('the brand suffix is consistent: site pages end with "| CONVRT" (never "CONVRT Studio"); blog articles end with "| CONVRT Studio" (never the short "| CONVRT")', () => {
  for (const p of pages.filter((x) => x.indexable && !IS_BLOG_ARTICLE.test(x.url))) assert.ok(!/\| CONVRT Studio$/.test(p.title), `${p.url}: ${p.title}`)
  for (const p of pages.filter((x) => x.indexable && IS_BLOG_ARTICLE.test(x.url))) assert.ok(!/\| CONVRT$/.test(p.title), `${p.url}: ${p.title}`)
})
