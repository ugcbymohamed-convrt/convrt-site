// Run with: npm run build && node --test tests/elyon-gallery.test.mjs
// The Elyon Dubai case-study gallery and the Creator Showcase "Long-term clients" filter (30 Nov 2026): inventory, owner wording in four languages, default tab, deferred media, shared components, links.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ELYON_GALLERY, ELYON_GALLERY_CATEGORIES, elyonCategory } from '../src/content/elyonGallery.js'
import { GRASPO_GALLERY, GRASPO_GALLERY_CATEGORIES } from '../src/content/graspoGallery.js'
import { ELYON_METRICS } from '../src/caseStudies/data.js'
import { IMAGE_VERSIONS } from '../src/content/imageVersions.js'
import { translate, hrefFor } from '../src/i18n/tr.js'
import { PATHS } from '../src/routes.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '')
const page = (p) => fs.readFileSync(path.join(ROOT, 'dist', p.replace(/^\//, ''), 'index.html'), 'utf8')
const section = (h, id) => { const i = h.indexOf(`id="${id}"`); return h.slice(h.lastIndexOf('<section', i), h.indexOf('</section>', i)) }

test('inventory: 16 genuine videos in four categories (4 / 4 / 4 / 4), Lifestyle & social first, each once with a real Stream id and its own poster', () => {
  assert.deepEqual(ELYON_GALLERY_CATEGORIES, ['lifestyle', 'street', 'comparison', 'discount'])
  assert.deepEqual(ELYON_GALLERY_CATEGORIES.map((c) => elyonCategory(c).length), [4, 4, 4, 4])
  assert.equal(ELYON_GALLERY.length, 16)
  for (const k of ['id', 'stream', 'poster']) assert.equal(new Set(ELYON_GALLERY.map((v) => v[k])).size, 16, `${k} is unique`)
  const graspo = new Set(GRASPO_GALLERY.map((v) => v.stream))
  for (const v of ELYON_GALLERY) {
    assert.match(v.stream, /^[0-9a-f]{32}$/, `${v.id}: a Cloudflare Stream uid, never a placeholder`)
    assert.ok(!graspo.has(v.stream), `${v.id}: not a Graspo video`)
    assert.ok(fs.existsSync(path.join(ROOT, 'public', v.poster)), `${v.id}: poster file exists`)
    assert.deepEqual(IMAGE_VERSIONS[v.poster].set, [270, 405, 540], `${v.id}: responsive variants`)
    assert.ok(v.poster.startsWith('/showcase/elyon-gallery/') && v.poster.includes(v.id))
  }
  assert.equal(ELYON_GALLERY.find((v) => v.id === 'discount-4').stream, 'fa02007b36fae2b3bb68c97cdd00e9fc', 'the already-hosted Eid offer clip is reused, not uploaded twice')
  assert.deepEqual(ELYON_GALLERY.map((v) => v.id), ['lifestyle-1', 'lifestyle-2', 'lifestyle-3', 'lifestyle-4', 'street-1', 'street-2', 'street-3', 'street-4', 'comparison-1', 'comparison-2', 'comparison-3', 'comparison-4', 'discount-1', 'discount-2', 'discount-3', 'discount-4'])
  assert.equal(ELYON_GALLERY.find((v) => v.id === 'street-4').stream, '0905b814e2ba3950197b5bfe1cefae38', 'the 4th street interview is the video on the right of the homepage Founder experience stage (showcase-elyon-2), reused, not uploaded twice')
  assert.ok(!ELYON_GALLERY.some((v) => ['views', 'title', 'caption', 'result', 'roas', 'creator'].some((k) => k in v)), 'no per-ad result, view count, title or creator is invented')
})

test('the heading uses the documented partnership total and unit in every language (never "videos", "tested" or "and counting")', () => {
  assert.equal(ELYON_METRICS[0].value, '160+'); assert.equal(ELYON_METRICS[0].label, 'Creatives Produced')
  const want = {
    es: ['Hemos producido', 'más de 160 creativos', 'para Elyon Dubai.'],
    fr: ['Nous avons produit', 'plus de 160 créas', 'pour Elyon Dubai.'],
    ar: ['أنتجنا', 'أكثر من 160 مادة إعلانية', 'لإيليون دبي.'],
  }
  assert.deepEqual(['We’ve produced', '160+ creatives', 'for Elyon Dubai.'].map((k) => translate('en', k)), ['We’ve produced', '160+ creatives', 'for Elyon Dubai.'])
  for (const [loc, parts] of Object.entries(want)) assert.deepEqual(['We’ve produced', '160+ creatives', 'for Elyon Dubai.'].map((k) => translate(loc, k).replace(/ /g, ' ')), parts, loc)
  assert.ok(![...code('src/components/elyon/ElyonGallery.jsx').matchAll(/tr\('([^']*)'\)/g)].some((m) => /counting|tested|videos/i.test(m[1])), 'no unsupported unit or claim in any string')
})

test('tab names fit two per row on a phone (owner, 30 Nov 2026: shortened wording), in order, in four languages', () => {
  const keys = ['Lifestyle & social', 'Street interviews', 'Comparisons', 'Discount offers']
  const want = {
    es: ['Estilo de vida', 'Entrevistas', 'Comparativas', 'Descuentos'],
    fr: ['Lifestyle et social', 'Micros-trottoirs', 'Comparatifs', 'Promotions'],
    ar: ['لايف ستايل وسوشيال', 'مقابلات الشارع', 'مقارنات أمام الكاميرا', 'عروض وخصومات'],
  }
  for (const [loc, v] of Object.entries(want)) assert.deepEqual(keys.map((k) => translate(loc, k)), v, loc)
  assert.deepEqual(['es', 'fr', 'ar'].map((l) => translate(l, 'Long-term clients')), ['Clientes de larga duración', 'Clients de longue date', 'عملاؤنا على المدى الطويل'])
})

test('the Elyon page in four languages opens on Lifestyle & social with its four posters, and no video, manifest or other category before a tap', () => {
  const heads = { '/case-studies/elyon': ['Lifestyle &amp; social', '160+ creatives'], '/es/case-studies/elyon': ['Estilo de vida', 'más de 160 creativos'], '/fr/case-studies/elyon': ['Lifestyle et social', 'plus de 160 créas'], '/ar/case-studies/elyon': ['لايف ستايل وسوشيال', 'أكثر من 160 مادة إعلانية'] }
  for (const [p, [tab, total]] of Object.entries(heads)) {
    const s = section(page(p), 'elyon-videos')
    assert.equal((s.match(/role="tab"/g) || []).length, 4, p)
    assert.match(s, new RegExp(`id="elyon-tab-lifestyle" aria-selected="true"[^>]*>${tab}<`), `${p}: first tab selected`)
    assert.equal((s.match(/aria-selected="true"/g) || []).length, 1, p)
    assert.ok(s.includes(`>${total}</span>`), `${p}: the production total is the emphasised part of the heading`)
    assert.equal((s.match(/<img /g) || []).length, 4, `${p}: the four posters of the first category`)
    assert.equal((s.match(/showcase\/elyon-gallery\/lifestyle-\d/g) || []).length >= 4, true)
    for (const other of ['street', 'comparison', 'discount']) assert.ok(!s.includes(`elyon-gallery/${other}-`), `${p}: ${other} posters are not requested on load`)
    assert.ok(!/<video|m3u8|videodelivery|cloudflarestream/.test(s), `${p}: nothing about a video before play`)
    assert.ok(s.includes('width="540" height="960"') && s.includes('loading="lazy"'))
    assert.ok(!/<p[ >]/.test(s), `${p}: no introduction or descriptions`)
  }
})

test('the Graspo gallery opens on the first tab of its language order (Million+ on Arabic, with its four view counts; "Meet the team" first on en/es/fr since 7026baa)', () => {
  const ar = section(page('/ar/case-studies/graspo'), 'showcase')
  assert.match(ar, /id="graspo-tab-million" aria-selected="true"/)
  assert.equal((ar.match(/7,554,467|1,968,076|1,203,387|264,338/g) || []).length, 4, 'the four exact counts, Western digits')
  for (const [p, first] of [['/case-studies/graspo', 'team'], ['/es/case-studies/graspo', 'team'], ['/fr/case-studies/graspo', 'team']]) assert.match(section(page(p), 'showcase'), new RegExp(`id="graspo-tab-${first}" aria-selected="true"`), p)
  assert.equal(GRASPO_GALLERY_CATEGORIES[0], 'million')
})

test('shared implementation: the Elyon gallery, the Graspo gallery and the Showcase rows use the same carousel, card and player', () => {
  for (const f of ['src/components/elyon/ElyonGallery.jsx', 'src/components/graspo/GraspoGallery.jsx']) assert.match(code(f), /CategoryGallery/)
  assert.match(code('src/components/gallery/CategoryGallery.jsx'), /useState\(categories\[0\]\)/, 'first category selected on every fresh load')
  assert.match(code('src/components/ourwork/LongTermClients.jsx'), /GalleryCarousel/)
  assert.match(code('src/ElyonCaseStudyPage.jsx'), /<ElyonGallery \/>/)
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/components/elyon/ElyonShowcase.jsx')))
  const car = code('src/components/gallery/GalleryCarousel.jsx')
  assert.match(car, /v\.removeAttribute\('src'\)[\s\S]*v\.load\(\)/, 'an unmounted player releases its stream')
  assert.ok(!/<video/.test(car.slice(0, car.indexOf('export function GalleryPlayer'))), 'no <video> outside the player')
})

test('Showcase: Long-term clients is a filter at the same level, inactive on load, with nothing of it in the HTML', () => {
  const labels = { '/creator-showcase': 'Long-term clients', '/es/creator-showcase': 'Clientes de larga duración', '/fr/creator-showcase': 'Clients de longue date', '/ar/creator-showcase': 'عملاؤنا على المدى الطويل' }
  for (const [p, label] of Object.entries(labels)) {
    const h = page(p)
    const m = h.match(new RegExp(`<button[^>]*aria-pressed="(true|false)"[^>]*>(?:(?!</button>).)*${label}`))
    assert.ok(m, `${p}: the tab exists`); assert.equal(m[1], 'false', `${p}: not the default view`)
    assert.ok(!/elyon-gallery|graspo-gallery|clients-elyon-heading/.test(h), `${p}: no client poster or row in the initial HTML`)
  }
})

test('Showcase client rows: both groups from the case-study records, one "View case study" link each, the visitor\'s language', () => {
  const s = code('src/components/ourwork/LongTermClients.jsx')
  assert.match(s, /videos: ELYON_GALLERY/); assert.match(s, /videos: GRASPO_GALLERY/)
  assert.match(s, /hrefFor\(group\.path\)/); assert.match(s, /path: PATHS\.caseStudyElyon/); assert.match(s, /path: PATHS\.caseStudyGraspo/)
  assert.match(s, /useState\(null\)[^\n]*ONE player/, 'one player across both rows')
  for (const [loc, pre] of [['en', ''], ['es', '/es'], ['fr', '/fr'], ['ar', '/ar']]) {
    assert.equal(hrefFor(PATHS.caseStudyElyon, loc), `${pre}/case-studies/elyon`); assert.equal(hrefFor(PATHS.caseStudyGraspo, loc), `${pre}/case-studies/graspo`)
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', pre.slice(1), 'case-studies/elyon/index.html')) && fs.existsSync(path.join(ROOT, 'dist', pre.slice(1), 'case-studies/graspo/index.html')), `${loc}: both destinations are prerendered`)
  }
  assert.equal(ELYON_GALLERY.length + GRASPO_GALLERY.length, 34)
  assert.match(code('src/components/ourwork/PortfolioLibrary.jsx'), /active\.id === CLIENTS_TAB\.id \? <ErrorBoundary><Suspense[\s\S]*?<LongTermClients \/><\/Suspense><\/ErrorBoundary>/, 'mounted only while the filter is selected, inside a boundary (a failed chunk cannot take the page down)')
  assert.match(code('src/components/ourwork/PortfolioLibrary.jsx'), /lazy\(\(\) => import\('\.\/LongTermClients\.jsx'\)\)/, 'its code loads on demand')
})

test('raw media stays out of the repository; the poster script reads only the owner\'s folder', () => {
  const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
  const files = walk('public/showcase/elyon-gallery')
  assert.ok(files.every((f) => f.endsWith('.webp')) && files.length === 64)
  assert.ok(!walk('public').some((f) => /elyon/i.test(f) && /\.(zip|mp4|mov)$/i.test(f)), 'no Elyon ZIP or MP4 in public/')
})

test('colours: the Elyon case-study gallery wears the case study\'s champagne gold; Graspo and the Showcase rows keep the sitewide lime', () => {
  const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
  const elyon = read('src/components/elyon/ElyonGallery.jsx')
  assert.match(elyon, /import \{ ACCENT \} from '\.\/theme\.js'/, 'the colour comes from the Elyon theme tokens')
  assert.match(elyon, /accent=\{\{ hex: ACCENT, rgb: '201 166 104' \}\}/, 'the gallery is given the Elyon accent (#c9a668)')
  assert.ok(!/text-lime|bg-lime|border-lime/.test(elyon), 'no lime utility on the Elyon gallery')
  for (const p of ['src/components/graspo/GraspoGallery.jsx', 'src/components/ourwork/LongTermClients.jsx']) assert.ok(!/accent=/.test(read(p)), `${p} stays lime`)
  const shared = read('src/components/gallery/GalleryCarousel.jsx') + read('src/components/gallery/CategoryGallery.jsx')
  assert.ok(!/(?<![\w-])(?:bg|text|border|outline|hover:bg|hover:border|border-t)-lime/.test(shared.split('\n').filter((l) => !/^\s*(\/\*|\*)/.test(l)).join('\n')), 'the shared modules read the --ga accent variable, not fixed lime utilities')
})
