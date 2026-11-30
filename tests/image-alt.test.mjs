// Run with: node --test tests/image-alt.test.mjs
// Image alt text (30 Nov 2026, docs/image-alt-text.md). Three layers:
//  1. Source: no raw <img> outside src/components/ui/Img.jsx, and every <Img> says `alt` or `decorative` (so a new image cannot ship without the author choosing).
//  2. Component: <Img> renders real alt text, renders alt="" ONLY for an explicit `decorative` reason, and refuses (throws while prerendering) when it gets neither.
//  3. Build: a real production build, then EVERY prerendered page of every locale has an explicit alt attribute on every <img>. alt="" is allowed (intentional); a missing attribute is not.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, createServer } from 'vite'
import react from '@vitejs/plugin-react'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { imgTags, auditDist, listHtmlFiles, routeOf } from '../scripts/audit-img-alt.mjs'
import { MEDIA_TITLES } from '../src/content/mediaTitles.js'
import { GRASPO_GALLERY, graspoCategoryOrder, galleryCategory } from '../src/content/graspoGallery.js'
import { ELYON_GALLERY_CATEGORIES, elyonCategory } from '../src/content/elyonGallery.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const SRC = path.join(ROOT, 'src')
const IMG_COMPONENT = path.join('src', 'components', 'ui', 'Img.jsx')

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
const sources = walk(SRC).filter((f) => /\.(jsx|js|tsx|ts)$/.test(f) && !f.includes(`${path.sep}i18n${path.sep}`))

/* Code with comments removed (block comments, JSX comments and // comments), so prose that mentions "<img>" is not mistaken for an element. */
const code = (file) => fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')

/* The opening tag that starts at `from`: up to the first "/>" or ">" at brace depth 0, outside quotes. */
function tagAt(src, from) {
  let depth = 0, q = null
  for (let i = from + 1; i < src.length; i++) {
    const c = src[i]
    if (q) { if (c === q && src[i - 1] !== '\\') q = null; continue }
    if (c === '"' || c === "'" || c === '`') { q = c; continue }
    if (c === '{') depth++
    else if (c === '}') depth--
    else if (depth === 0 && c === '>') return src.slice(from, i + 1)
  }
  return src.slice(from)
}

// ── 1. source ────────────────────────────────────────────────────────────────────
test('source: no raw <img> element and no createElement("img") outside the shared Img component', () => {
  const offenders = []
  for (const f of sources) {
    const rel = path.relative(ROOT, f)
    if (rel === IMG_COMPONENT) continue
    const src = code(f)
    if (/<img[\s/>]/.test(src) || /createElement\(\s*['"]img['"]/.test(src)) offenders.push(rel)
  }
  assert.deepEqual(offenders, [], `use <Img alt="…" /> or <Img decorative="reason" /> from src/components/ui/Img.jsx instead of a raw <img> in: ${offenders.join(', ')}`)
})

test('source: every <Img> states alt text or a decorative reason (and never both)', () => {
  const problems = []
  let count = 0
  for (const f of sources) {
    if (path.relative(ROOT, f) === IMG_COMPONENT) continue
    const src = code(f)
    const re = /<Img[\s/>]/g
    let m
    while ((m = re.exec(src))) {
      count++
      const tag = tagAt(src, m.index)
      const line = src.slice(0, m.index).split('\n').length
      const hasAlt = /\salt\s*=/.test(tag)
      const hasDecorative = /\sdecorative\s*=/.test(tag)
      if (hasAlt === hasDecorative) problems.push(`${path.relative(ROOT, f)} (<Img> #${line}): ${hasAlt ? 'both alt and decorative' : 'neither alt nor decorative'}`)
      if (/\salt\s*=\s*""/.test(tag) || /\salt\s*=\s*\{\s*(['"`])\1\s*\}/.test(tag)) problems.push(`${path.relative(ROOT, f)} (<Img> #${line}): alt="" is written as decorative="reason", not as an empty alt`)
      if (hasDecorative && !/\sdecorative\s*=\s*(\{?\s*)?["'`][^"'`]{12,}["'`]/.test(tag)) problems.push(`${path.relative(ROOT, f)} (<Img> #${line}): decorative needs a written reason (12+ characters)`)
    }
  }
  assert.ok(count >= 30, `expected to find the site's images, found ${count}`)
  assert.deepEqual(problems, [])
})

// ── 2. the component ─────────────────────────────────────────────────────────────
let vite, Img
before(async () => {
  vite = await createServer({ root: ROOT, configFile: false, plugins: [react()], server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' })
  Img = (await vite.ssrLoadModule('/src/components/ui/Img.jsx')).default
})
after(async () => { await vite?.close() })

const html = (el) => renderToStaticMarkup(el)

test('Img: informative images keep their alt text', () => {
  const out = html(React.createElement(Img, { src: '/a.webp', alt: 'A gold perfume bottle on a black background.', width: 10, height: 20 }))
  assert.equal(imgTags(out)[0].attrs.alt, 'A gold perfume bottle on a black background.')
  assert.equal(imgTags(out)[0].attrs.width, '10')
})

test('Img: `decorative` renders an explicit empty alt, and the reason is not written to the page', () => {
  const out = html(React.createElement(Img, { src: '/a.webp', decorative: 'poster of a named play button' }))
  const [tag] = imgTags(out)
  assert.equal(tag.hasAlt, true)
  assert.equal(tag.attrs.alt, '')
  assert.ok(!out.includes('poster of a named play button'))
  assert.ok(!/decorative/.test(out))
})

test('Img: no alt and no decorative reason fails the prerender instead of shipping a bare <img>', () => {
  assert.throws(() => html(React.createElement(Img, { src: '/a.webp' })), /needs|give it `alt`/i)
  assert.throws(() => html(React.createElement(Img, { src: '/a.webp', alt: '   ' })), /alt/)
  assert.throws(() => html(React.createElement(Img, { src: '/a.webp', alt: undefined })), /alt/)
})

test('Img: alt and decorative together, or a decorative flag without a reason, are rejected', () => {
  assert.throws(() => html(React.createElement(Img, { src: '/a.webp', alt: 'x', decorative: 'because' })), /both/)
  assert.throws(() => html(React.createElement(Img, { src: '/a.webp', decorative: true })), /reason/)
  assert.throws(() => html(React.createElement(Img, { src: '/a.webp', decorative: '' })), /reason/)
})

test('audit parser: finds <img> with and without alt, tolerates ">" inside values, ignores scripts and comments', () => {
  const doc = `<p>x</p><img src="/a.webp" alt="A > B"/><img src=/b.webp alt=""><img src="/c.webp"><!-- <img src="/no.webp"> --><script>var s = '<img src="/no2.webp">'</script><IMG SRC="/d.webp" ALT='single'>`
  const tags = imgTags(doc)
  assert.deepEqual(tags.map((t) => [t.attrs.src, t.hasAlt, t.attrs.alt ?? null]), [['/a.webp', true, 'A > B'], ['/b.webp', true, ''], ['/c.webp', false, null], ['/d.webp', true, 'single']])
})

// ── 3. the whole prerendered site ───────────────────────────────────────────────
let tmp, dist
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'convrt-alt-'))
  dist = path.join(tmp, 'dist')
  const pub = path.join(tmp, 'public')
  fs.mkdirSync(pub)
  fs.cpSync(path.join(ROOT, 'public', 'fonts'), path.join(pub, 'fonts'), { recursive: true })
  await build({ root: ROOT, logLevel: 'silent', publicDir: pub, build: { outDir: dist, emptyOutDir: true } })
})
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }) })

test('build: every <img> on every prerendered page has an explicit alt attribute (alt="" allowed, missing not)', () => {
  const pages = auditDist(dist)
  assert.ok(pages.length >= 80, `expected the whole site to be prerendered, got ${pages.length} pages`)
  const total = pages.reduce((n, p) => n + p.total, 0)
  assert.ok(total >= 400, `expected hundreds of images across the site, found ${total}`)
  const missing = pages.filter((p) => p.missing.length).map((p) => `${p.route}: ${p.missing.join(', ')}`)
  assert.deepEqual(missing, [])
})

test('build: all four languages are covered, and the SaaS page images are not left without an alt attribute', () => {
  const routes = listHtmlFiles(dist).map((f) => routeOf(dist, f))
  for (const prefix of ['/es/', '/fr/', '/ar/']) assert.ok(routes.some((r) => r.startsWith(prefix)), `no prerendered ${prefix} pages`)
  const saas = auditDist(dist).find((p) => p.route === '/saas-video-production')
  assert.ok(saas && saas.total >= 7)
  assert.deepEqual(saas.missing, [])
})

test('build: Graspo gallery posters carry a description in every language (they show print-shop details no title repeats)', () => {
  for (const [route, re] of [['/case-studies/graspo', /(\S+\s+){5,}\S+/], ['/es/case-studies/graspo', /(\S+\s+){5,}\S+/], ['/fr/case-studies/graspo', /(\S+\s+){5,}\S+/], ['/ar/case-studies/graspo', /[؀-ۿ]/]]) {
    const file = path.join(dist, route, 'index.html')
    const posters = imgTags(fs.readFileSync(file, 'utf8')).filter((t) => /\/showcase\/graspo-gallery\//.test(t.attrs.src ?? ''))
    assert.ok(posters.length >= 4, `${route}: expected the gallery posters`)
    for (const p of posters) {
      assert.match(p.attrs.alt, re, `${route}: poster ${p.attrs.src} needs a real description`)
      assert.ok(p.attrs.alt.length > 25, `${route}: poster ${p.attrs.src} alt too short`)
    }
  }
})

test('build: a described alt is never a file name, a bare "image"/"photo", or an untranslated English sentence on a translated page', () => {
  const bad = []
  for (const p of auditDist(dist)) {
    const translated = /^\/(es|fr|ar)(\/|$)/.test(p.route)
    for (const d of p.described) {
      if (/\.(webp|png|jpe?g|svg|gif)\b/i.test(d.alt) || /^(image|photo|picture|img|thumbnail)\d*$/i.test(d.alt.trim())) bad.push(`${p.route}: "${d.alt}" looks like a file name or placeholder`)
      // Brand-only alts (a logo) are allowed in any language; a sentence in English on a translated page is not.
      if (translated && /^[\x00-\x7F’“”—·.,:;!?'"()\- ]+$/.test(d.alt) && d.alt.trim().split(/\s+/).length >= 5 && /\b(the|with|and|of|for)\b/i.test(d.alt)) bad.push(`${p.route}: "${d.alt}" is English text on a translated page`)
    }
  }
  assert.deepEqual(bad, [])
})

const unescape = (t) => t.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

test('build: every Graspo gallery play button is named after its clip, in every language, on the tab the page opens on', () => {
  for (const [route, locale] of [['/case-studies/graspo', 'en'], ['/es/case-studies/graspo', 'es'], ['/fr/case-studies/graspo', 'fr'], ['/ar/case-studies/graspo', 'ar']]) {
    const html = fs.readFileSync(path.join(dist, route, 'index.html'), 'utf8')
    const opening = galleryCategory(graspoCategoryOrder(locale)[0])
    assert.ok(opening.length >= 4)
    const labels = [...html.matchAll(/<button type="button" aria-label="([^"]+)"[^>]*>\s*<img /g)].map((m) => unescape(m[1]))
    assert.equal(labels.length, opening.length, `${route}: expected one play button per clip of the opening tab`)
    opening.forEach((v, i) => {
      const title = MEDIA_TITLES[v.stream][locale]
      assert.ok(labels[i].endsWith(title), `${route}: button ${i + 1} is "${labels[i]}", expected it to end with "${title}"`)
      assert.ok(labels[i].length > title.length, `${route}: the play button must say it plays a video, not only repeat the title`)
    })
    assert.equal(new Set(labels).size, labels.length, `${route}: two play buttons share a name`)
  }
  assert.equal(GRASPO_GALLERY.length, Object.keys(MEDIA_TITLES).filter((id) => GRASPO_GALLERY.some((v) => v.stream === id)).length)
})

test('build: the /scale previews are each named after their own clip (no "creative preview", no repeated name)', () => {
  const html = fs.readFileSync(path.join(dist, 'scale', 'index.html'), 'utf8')
  const names = [...html.matchAll(/aria-label="(Play [^"]+ video: [^"]+)"/g)].map((m) => unescape(m[1]))
  assert.equal(names.length, 4, names.join(' | '))
  assert.equal(new Set(names).size, 4)
  assert.ok(names.every((n) => !/creative preview/i.test(n)), names.join(' | '))
  assert.ok(names.some((n) => n.includes(MEDIA_TITLES['15dd5505109f6821ccdcb13fc3cdc1fd'].en)), 'the CTP clip keeps its title on /scale')
})

test('build: the Elyon gallery opens on Lifestyle & social in every language and its posters carry a description (the clips carry no title on purpose: the name is category and position)', () => {
  for (const [route, re] of [['/case-studies/elyon', /(\S+\s+){5,}\S+/], ['/es/case-studies/elyon', /(\S+\s+){5,}\S+/], ['/fr/case-studies/elyon', /(\S+\s+){5,}\S+/], ['/ar/case-studies/elyon', /[؀-ۿ]/]]) {
    const html = fs.readFileSync(path.join(dist, route, 'index.html'), 'utf8')
    const posters = imgTags(html).filter((t) => /\/showcase\/elyon-gallery\//.test(t.attrs.src ?? ''))
    assert.equal(posters.length, 4, `${route}: the opening tab shows four clips`)
    assert.ok(posters.every((p) => /lifestyle-\d/.test(p.attrs.src)), `${route}: the gallery must open on the Lifestyle & social tab`)
    for (const p of posters) {
      assert.match(p.attrs.alt, re, `${route}: poster ${p.attrs.src} needs a real description`)
      assert.ok(p.attrs.alt.length > 25)
    }
  }
})

test('build: every Elyon gallery play button carries its own accessible name (never "category, n/total"), in every language', () => {
  for (const [route, locale] of [['/case-studies/elyon', 'en'], ['/es/case-studies/elyon', 'es'], ['/fr/case-studies/elyon', 'fr'], ['/ar/case-studies/elyon', 'ar']]) {
    const html = fs.readFileSync(path.join(dist, route, 'index.html'), 'utf8')
    const opening = elyonCategory(ELYON_GALLERY_CATEGORIES[0])
    const labels = [...html.matchAll(/<button type="button" aria-label="([^"]+)"[^>]*>\s*<img /g)].map((m) => unescape(m[1]))
    assert.equal(labels.length, opening.length, `${route}: one play button per clip of the opening tab`)
    opening.forEach((v, i) => {
      const title = MEDIA_TITLES[v.stream][locale]
      assert.ok(labels[i].endsWith(title) && labels[i].length > title.length, `${route}: button ${i + 1} is "${labels[i]}", expected it to name the clip "${title}"`)
      assert.ok(!/\d\s*\/\s*\d/.test(labels[i]), `${route}: no n/total in a name`)
    })
    const panel = html.split('id="elyon-gallery-panel"')[1] ?? ''
    for (const v of opening) assert.ok(!panel.includes('>' + MEDIA_TITLES[v.stream][locale].replace(/&/g, '&amp;') + '<'), `${route}: the title of ${v.id} must stay invisible (accessible name only)`)
  }
})
