// Run with: node --test tests/rendering-integrity.test.mjs
// Rendering regression protection (4 Dec 2026): every indexable route must ship real, ROUTE-SPECIFIC content in its HTML, and the browser entry must never be able to wipe it.
//
//  1. The page checker (src/lib/routes/pageIntegrity.js) catches each failure we care about: empty root, metadata-only page, missing/duplicated headline, wrong language,
//     wrong canonical or indexing directive, missing links, lost content, a route that does not contain its own text.
//  2. A real production build: every route (4 languages, every published blog article, private pages) passes its own expectations; sitemap, canonical and noindex agree;
//     no two different pages share the same body; the committed baseline covers every page that is not a blog article.
//  3. The browser entry: a page's code chunks are loaded BEFORE hydration, a failure leaves the prerendered HTML alone, and an error boundary wraps the app.
//  Content surviving real JavaScript (and failed chunks, a missing browser API) is verified in a real browser by scripts/audit-rendering.mjs (CI: .github/workflows/rendering-validation.yml).
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { pageProblems, inspectPage, localeProfile, LOCALE_LIMITS } from '../src/lib/routes/pageIntegrity.js'
import { blogBodies, readBaseline, validateRoute } from '../src/lib/routes/distValidation.js'
import { openingText } from '../src/lib/routes/pageExpectations.js'
import blogContent, { loadBlogContent } from '../vite-plugin-blog.js'
import { selectPublished } from '../src/lib/blog/schema.js'
import { allRoutePaths, routeFile } from '../src/lib/routes/staticRoutes.js'
import { PRIVATE_PATH_LIST } from '../src/routes.js'
import { SITE_URL } from '../src/config.js'
import { expectationFor } from '../src/lib/routes/pageExpectations.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')

// ── 1. the checker ─────────────────────────────────────────────────────────────────────────
const LINKS = Array.from({ length: 6 }, (_, i) => `<a href="/page-${i}">link ${i}</a>`).join('')
const EN_TEXT = 'We make short videos for brands that want results, and every concept is written for your audience.'
const html = ({ root, lang = 'en', dir, canonical = `${SITE_URL}/x`, robots = '', ssr = '/x', extra = '' } = {}) =>
  `<!doctype html><html lang="${lang}"${dir ? ` dir="${dir}"` : ''}><head><title>T</title>${canonical ? `<link rel="canonical" href="${canonical}" />` : ''}${robots ? `<meta name="robots" content="${robots}" />` : ''}</head><body class="bg-canvas">` +
  `<div id="root" data-ssr-path="${ssr}">${root ?? `<header><a href="/">Home</a></header><main><h1>A real headline</h1><p>${EN_TEXT}</p>${LINKS}${extra}</main>`}</div></body></html>`
const GOOD = { path: '/x', locale: 'en', htmlLang: 'en', dir: 'ltr', canonical: `${SITE_URL}/x`, indexable: true }

test('checker: a sound page has no problems', () => assert.deepEqual(pageProblems(html(), GOOD), []))

test('checker: an EMPTY root (the Search Console failure) is flagged', () => {
  const p = pageProblems(html({ root: '' }), GOOD)
  assert.ok(p.some((m) => /EMPTY/.test(m)), p.join('|'))
})

test('checker: a metadata-only page (head complete, body without headline or main text) is flagged', () => {
  const p = pageProblems(html({ root: '<header><a href="/">Home</a></header><main></main>' }), GOOD)
  assert.ok(p.some((m) => /0 <h1>/.test(m)) && p.some((m) => /no text/.test(m)), p.join('|'))
})

test('checker: no <div id="root"> at all, a wrong or missing data-ssr-path, a Suspense fallback marker', () => {
  assert.match(pageProblems('<html><body><main><h1>x</h1></main></body></html>', GOOD)[0], /no <div id="root">/)
  assert.ok(pageProblems(html({ ssr: '/other' }), GOOD).some((m) => /data-ssr-path/.test(m)))
  assert.ok(pageProblems(html({ extra: '<!--$!--><div></div>' }), GOOD).some((m) => /Suspense fallback/.test(m)))
})

test('checker: exactly one headline, and (blog) the exact one', () => {
  assert.ok(pageProblems(html({ extra: '<h1>Second</h1>' }), GOOD).some((m) => /2 <h1>/.test(m)))
  assert.ok(pageProblems(html(), { ...GOOD, h1Equals: 'A different title' }).some((m) => /expected "A different title"/.test(m)))
  assert.deepEqual(pageProblems(html(), { ...GOOD, h1Equals: 'A real headline' }), [])
})

test('checker: route-specific text: a floor from the route\'s own baseline and text the route cannot be without', () => {
  assert.ok(pageProblems(html(), { ...GOOD, minMainText: 5000 }).some((m) => /content was lost/.test(m)))
  assert.ok(pageProblems(html(), { ...GOOD, mustContain: ['The opening paragraph of another article'] }).some((m) => /required text/.test(m)))
  assert.deepEqual(pageProblems(html(), { ...GOOD, mustContain: ['every concept is written for your audience'], minMainText: 50 }), [])
})

test('checker: too few crawlable internal links is flagged; private pages may have none', () => {
  const few = html({ root: `<main><h1>Headline here</h1><p>${EN_TEXT}</p><a href="/a">a</a></main>` })
  assert.ok(pageProblems(few, GOOD).some((m) => /1 internal links/.test(m)))
  assert.deepEqual(pageProblems(few, { ...GOOD, minLinks: 0 }), [])
})

test('checker: the wrong language is flagged (English copy on a Spanish/French page, Latin text on an Arabic page, wrong lang/dir attributes)', () => {
  const asEs = { ...GOOD, locale: 'es', htmlLang: 'es', indexable: true }
  const en = pageProblems(html({ lang: 'es' }), asEs)
  assert.ok(en.some((m) => /English function words/.test(m)), en.join('|'))
  const es = html({ lang: 'es', root: `<main><h1>Videos para marcas</h1><p>Creamos vídeos cortos para marcas que buscan resultados y cada concepto se escribe para su público objetivo.</p>${LINKS}</main>` })
  assert.deepEqual(pageProblems(es, asEs), [])
  const ar = pageProblems(html({ lang: 'ar', dir: 'rtl' }), { ...GOOD, locale: 'ar', htmlLang: 'ar', dir: 'rtl' })
  assert.ok(ar.some((m) => /Arabic/.test(m)), ar.join('|'))
  assert.ok(pageProblems(html({ lang: 'en' }), { ...asEs, localeCheck: false }).some((m) => /<html lang> is "en", expected "es"/.test(m)))
  assert.ok(pageProblems(html({ lang: 'ar' }), { ...GOOD, locale: 'ar', htmlLang: 'ar', dir: 'rtl', localeCheck: false }).some((m) => /dir/.test(m)))
  const prof = localeProfile(EN_TEXT)
  assert.ok(prof.englishStopShare > LOCALE_LIMITS.es * 2, 'English prose sits far above the limit, so real translations pass with room to spare')
})

test('checker: canonical and indexing directives must be exactly what the route declares', () => {
  assert.ok(pageProblems(html({ canonical: `${SITE_URL}/y` }), GOOD).some((m) => /canonical/.test(m)))
  assert.ok(pageProblems(html({ canonical: '' }), GOOD).some((m) => /canonical/.test(m)))
  assert.ok(pageProblems(html({ robots: 'noindex' }), GOOD).some((m) => /indexable but carries/.test(m)))
  assert.ok(pageProblems(html(), { ...GOOD, indexable: false }).some((m) => /must be noindex/.test(m)))
  assert.deepEqual(pageProblems(html({ robots: 'noindex, follow' }), { ...GOOD, indexable: false }), [])
})

test('openingText: the first plain sentence of a Markdown body, cut before inline syntax', () => {
  assert.equal(openingText('\n## Heading\n\nArtificial intelligence has changed the economics of video production.\n\nMore.'), 'Artificial intelligence has changed the economics of video p')
  assert.equal(openingText('![img](/a.webp)\n\nShort.\n\nBrands that **test** hooks learn faster than brands that guess about creative direction.'), null, 'a run too short to search for is skipped, never guessed')
  assert.equal(openingText('Every concept we write is tested against the hook of the previous one, with **bold** words.'), 'Every concept we write is tested against the hook of the pre')
  assert.equal(openingText('# Only a heading'), null)
})

// ── 2. a real production build ────────────────────────────────────────────────────────────
let tmp, dist, routes, ctx
const pageOf = (p) => fs.readFileSync(path.join(dist, routeFile(p)), 'utf8')

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'convrt-rendering-'))
  dist = path.join(tmp, 'dist')
  const pub = path.join(tmp, 'public')
  fs.mkdirSync(pub)
  fs.cpSync(path.join(ROOT, 'public', 'fonts'), path.join(pub, 'fonts'), { recursive: true })
  fs.copyFileSync(path.join(ROOT, 'public', 'robots.txt'), path.join(pub, 'robots.txt'))
  const { analyzed } = loadBlogContent()
  const publishedMetas = selectPublished(analyzed.map((a) => a.meta).filter(Boolean))
  ctx = { publishedMetas, bodies: blogBodies(analyzed), baseline: readBaseline() }
  routes = allRoutePaths(publishedMetas)
  // The build itself runs the same checks and throws on any problem: reaching the assertions below already proves the build gate is on.
  await build({ root: ROOT, logLevel: 'silent', publicDir: pub, build: { outDir: dist, emptyOutDir: true } })
})
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }) })

test('every route of every language (and each published blog article) passes its own expectations', () => {
  assert.ok(routes.length > 100, `only ${routes.length} routes`)
  const bad = routes.flatMap((p) => validateRoute(p, pageOf(p), ctx))
  assert.deepEqual(bad, [])
})

test('all four languages and the blog are covered by the route list', () => {
  for (const prefix of ['/es/', '/fr/', '/ar/', '/blog/']) assert.ok(routes.some((p) => p.startsWith(prefix)), prefix)
  for (const p of ['/', '/es', '/fr', '/ar', '/pricing', '/ar/case-studies/graspo', '/case-studies/elyon', '/ugc-video-agency']) assert.ok(routes.includes(p), p)
  assert.ok(routes.filter((p) => /\/blog\/[^/]+$/.test(p)).length >= 12, 'every published blog article is a route')
})

test('every blog article: its own title is the headline and its own opening paragraph is in the HTML', () => {
  const articles = routes.filter((p) => /\/blog\/[^/]+$/.test(p))
  for (const p of articles) {
    const e = expectationFor(p, ctx)
    assert.ok(e.h1Equals, `${p}: expected headline known`)
    assert.ok(e.mustContain?.length, `${p}: opening text known`)
    assert.ok(e.minMainText > 500, `${p}: body floor known`)
    assert.ok(inspectPage(pageOf(p)).h1s[0] === e.h1Equals.replace(/\s+/g, ' ').trim(), `${p}: headline`)
  }
})

test('the committed baseline covers every page that is not a blog article (so a gutted page cannot pass unnoticed)', () => {
  const missing = routes.filter((p) => !p.includes('/blog/') && !PRIVATE_PATH_LIST.includes(p) && !ctx.baseline[p])
  assert.deepEqual(missing, [], 'run `node scripts/validate-dist.mjs --write-baseline` after adding a page')
})

test('sitemap ↔ HTML in every language: each listed URL is indexable, canonical to itself; noindex pages are not listed', () => {
  const xmls = fs.readdirSync(dist).filter((f) => /^sitemap.*\.xml$/.test(f)).map((f) => fs.readFileSync(path.join(dist, f), 'utf8'))
  const locs = new Set(xmls.flatMap((x) => [...x.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])).filter((u) => !/sitemap.*\.xml$/.test(u)))
  assert.ok(locs.size >= 50, `${locs.size} sitemap URLs`)
  for (const loc of locs) {
    const p = new URL(loc).pathname.replace(/\/$/, '') || '/'
    const info = inspectPage(pageOf(p))
    assert.deepEqual(info.canonical, [loc], `${loc}: canonical`)
    assert.ok(!/noindex/i.test(info.robots ?? ''), `${loc}: listed in the sitemap but noindex`)
    assert.equal(info.h1s.length, 1, `${loc}: one headline`)
  }
  for (const p of routes) {
    const info = inspectPage(pageOf(p))
    if (/noindex/i.test(info.robots ?? '')) assert.ok(!locs.has(`${SITE_URL}${p === '/' ? '/' : p}`), `${p}: noindex but in the sitemap`)
  }
})

test('no two different pages share the same body: only the documented duplicates (/case-studies*, same canonical) may', () => {
  const byBody = new Map()
  for (const p of routes) {
    if (PRIVATE_PATH_LIST.includes(p)) continue
    const info = inspectPage(pageOf(p))
    const key = crypto.createHash('sha1').update(info.mainText).digest('hex')
    byBody.set(key, [...(byBody.get(key) ?? []), { p, canonical: info.canonical[0] }])
  }
  for (const group of byBody.values()) {
    if (group.length < 2) continue
    assert.equal(new Set(group.map((g) => g.canonical)).size, 1, `identical body under different canonicals: ${group.map((g) => g.p).join(', ')}`)
    assert.ok(group.every((g) => /\/case-studies/.test(g.p)), `unexpected duplicate: ${group.map((g) => g.p).join(', ')}`)
  }
})

test('the headline of every indexable page is unique within its language (a shared shell cannot pass as many pages)', () => {
  const seen = new Map()
  for (const p of routes) {
    if (PRIVATE_PATH_LIST.includes(p) || /\/case-studies$/.test(p)) continue
    const info = inspectPage(pageOf(p))
    if (/noindex/i.test(info.robots ?? '')) continue
    const key = `${info.htmlLang}|${info.h1s[0]}`
    assert.ok(!seen.has(key), `${p} and ${seen.get(key)} share the headline "${info.h1s[0]}"`)
    seen.set(key, p)
  }
})

test('the root of every page is the server render for that very path (stamp) and nothing is left empty', () => {
  for (const p of routes) {
    const info = inspectPage(pageOf(p))
    assert.equal(info.ssrPath, p, p)
    assert.equal(info.rootEmpty, false, p)
  }
  assert.ok(fs.readFileSync(path.join(dist, '404.html'), 'utf8').includes('<div id="root"></div>'), 'only the 404 shell is empty by design (noindex, HTTP 404)')
})

// ── 3. the browser entry cannot wipe the prerendered page ─────────────────────────────────
test('main.jsx: loads the page\'s chunks before hydrating, never attaches after a failure, keeps the served HTML, wraps the app in a boundary', () => {
  const main = read('src/main.jsx')
  assert.match(main, /chunkLoadersFor\(window\.location\.pathname\)/, 'the route chunks are awaited before hydration')
  assert.ok(!/ready\.then\(attach, attach\)/.test(main), 'a failed prerequisite must not trigger hydration (that wiped the page)')
  assert.match(main, /data-hydration', 'skipped'/, 'a skipped hydration is recorded')
  assert.match(main, /<ErrorBoundary snapshot=\{snapshot\}>/, 'the app is wrapped in the snapshot boundary')
  assert.match(main, /const snapshot = hydrate \? container\.innerHTML : null/, 'the snapshot is the served markup, captured before React touches it')
  const boundary = read('src/components/ErrorBoundary.jsx')
  assert.match(boundary, /getDerivedStateFromError/)
  assert.match(boundary, /dangerouslySetInnerHTML=\{\{ __html: this\.props\.snapshot \}\}/)
})

test('every lazily loaded route goes through lazyPage, so its loader can be awaited before hydration', () => {
  const app = read('src/App.jsx')
  assert.ok(!/[^a-zA-Z]lazy\(/.test(app), 'App.jsx must use lazyPage(), never React.lazy directly')
  assert.ok((app.match(/lazyPage\(\(\) => import\(/g) ?? []).length >= 20)
  assert.match(read('src/components/ourwork/PortfolioLibrary.jsx'), /<ErrorBoundary><Suspense[\s\S]*<LongTermClients \/>/, 'the optional gallery chunk cannot take the page down')
})

test('chunkLoadersFor: each URL names exactly the chunks its first render needs', async () => {
  const server = await createServer({ root: ROOT, configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true }, plugins: [react(), blogContent()] })
  try {
    const { chunkLoadersFor } = await server.ssrLoadModule('/src/App.jsx')
    for (const p of ['/ar/case-studies/graspo', '/pricing', '/fr/pricing', '/blog/ugc-whitelisting', '/ugc-video-agency', '/creator-onboarding', '/this-page-does-not-exist']) {
      const loaders = chunkLoadersFor(p)
      assert.equal(loaders.length, 1, `${p}: exactly the route's own chunk`)
      assert.equal(typeof loaders[0], 'function', p)
    }
    assert.equal(chunkLoadersFor('/').length, 1, 'the English homepage lazily loads its creator carousel')
    assert.equal(chunkLoadersFor('/ar/').length, 1)
    assert.equal(chunkLoadersFor('/fr').length, 1)
    assert.equal(chunkLoadersFor('/es').length, 0, 'the Spanish homepage has no lazy chunk')
    assert.notEqual(chunkLoadersFor('/pricing')[0], chunkLoadersFor('/fr/pricing')[0] === undefined ? null : undefined, 'sanity')
  } finally {
    await server.close()
  }
})
