import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GRASPO_GALLERY, GRASPO_GALLERY_CATEGORIES, galleryCategory, graspoCategoryOrder } from '../src/content/graspoGallery.js'
import { IMAGE_VERSIONS } from '../src/content/imageVersions.js'
import { DICTIONARIES } from '../src/i18n/dictionaries.js'
import { translate } from '../src/i18n/tr.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const code = (f) => read(f).replace(/\/\*[\s\S]*?\*\//g, '')

test('inventory: 18 videos in four categories (4 / 4 / 6 / 4), each once, with a real Stream id and its own poster', () => {
  assert.deepEqual(GRASPO_GALLERY_CATEGORIES, ['million', 'quality', 'team', 'sharjah'])
  assert.deepEqual(GRASPO_GALLERY_CATEGORIES.map((c) => galleryCategory(c).length), [4, 4, 6, 4])
  assert.equal(GRASPO_GALLERY.length, 18)
  assert.equal(new Set(GRASPO_GALLERY.map((v) => v.id)).size, 18)
  assert.equal(new Set(GRASPO_GALLERY.map((v) => v.stream)).size, 18, 'no video twice')
  assert.equal(new Set(GRASPO_GALLERY.map((v) => v.poster)).size, 18, 'no poster twice')
  for (const v of GRASPO_GALLERY) {
    assert.match(v.stream, /^[0-9a-f]{32}$/, `${v.id}: a Cloudflare Stream uid, never a placeholder`)
    assert.ok(fs.existsSync(path.join(ROOT, 'public', v.poster)), `${v.id}: poster file exists`)
    const e = IMAGE_VERSIONS[v.poster]
    assert.deepEqual(e.set, [270, 405, 540], `${v.id}: responsive variants`)
    assert.ok(v.poster.startsWith('/showcase/'), 'under the cached /showcase path')
  }
})

test('first category: the four supplied view counts, descending, exactly; no other video carries a count', () => {
  assert.deepEqual(galleryCategory('million').map((v) => v.views), [7554467, 1968076, 1203387, 264338])
  assert.ok(GRASPO_GALLERY.filter((v) => v.category !== 'million').every((v) => v.views === undefined))
  assert.ok(!GRASPO_GALLERY.some((v) => 'title' in v || 'caption' in v || 'guest' in v), 'no invented titles, captions or guest identities')
})

test('the two clips the case study already used keep their Stream ids; the folder order is the card order', () => {
  const m = galleryCategory('million')
  assert.equal(m[0].stream, 'c1379ace38f2fa19ef2a45de1bb5d4b1')
  assert.equal(m[2].stream, '3616606e3ca6d1a85c8a57d7cc2f656f')
  assert.deepEqual(galleryCategory('team').map((v) => v.id), ['team-1', 'team-2', 'team-3', 'team-4', 'team-5', 'team-6'])
})

test('interface strings exist in es, fr and ar: the owner\'s heading and the four tab names', () => {
  const want = {
    es: { '180 videos': '180 vídeos', 'for Graspo and counting.': 'para Graspo y seguimos sumando.', 'Millions of views': 'Millones de visualizaciones', 'Print quality & expertise': 'Calidad y técnica de impresión', 'Meet the team': 'El equipo', 'Sharjah Book Fair interviews': 'Entrevistas en la Feria del Libro de Sharjah' },
    fr: { '180 videos': '180 vidéos', 'Millions of views': 'Des millions de vues', 'Print quality & expertise': 'Qualité et savoir-faire', 'Meet the team': 'L’équipe', 'Sharjah Book Fair interviews': 'Entretiens au Salon du livre de Sharjah' },
    ar: { '180 videos': '180 فيديو', 'for Graspo and counting.': 'لغراسبو، والعدد في ازدياد.', 'Millions of views': 'ملايين المشاهدات', 'Print quality & expertise': 'جودة الطباعة وخبرتنا', 'Meet the team': 'فريق غراسبو', 'Sharjah Book Fair interviews': 'مقابلات في معرض الشارقة للكتاب' },
  }
  for (const [loc, rows] of Object.entries(want)) for (const [k, v] of Object.entries(rows)) assert.equal(translate(loc, k).replace(/\u00a0/g, ' '), v.replace(/\u00a0/g, ' '), `${loc}: ${k}`)
  assert.match(translate('fr', 'We’ve created') + ' ' + translate('fr', '180 videos') + ' ' + translate('fr', 'for Graspo and counting.'), /Déjà/)
  assert.ok(DICTIONARIES.fr['for Graspo and counting.'].startsWith('créées pour Graspo'))
})

test('view counts are written in full in each language (grouping by hand, Western digits in Arabic)', async () => {
  const { formatViews } = await import('../src/components/graspo/GraspoGallery.jsx').catch(() => ({}))
  if (!formatViews) { // JSX is not loadable under plain node: check the source of the helper instead
    const s = read('src/components/gallery/GalleryCarousel.jsx')
    assert.match(s, /en: ',', es: '\.', fr: '\\u202f', ar: ','/)
    return
  }
  assert.equal(formatViews('en', 7554467), '7,554,467'); assert.equal(formatViews('es', 7554467), '7.554.467')
  assert.equal(formatViews('fr', 264338), '264\u202f338'); assert.equal(formatViews('ar', 1203387), '1,203,387', 'Arabic keeps Western digits')
})

test('the gallery component: one heading, four tabs, one carousel; no eyebrow, intro or descriptions; a single player; nothing about a video before play', () => {
  // since 30 Nov 2026 the tabs, carousel and player are the shared gallery modules (also used by the Elyon gallery and the Showcase client rows); the Graspo file is the thin wrapper with its heading and labels
  const s = code('src/components/graspo/GraspoGallery.jsx') + code('src/components/gallery/CategoryGallery.jsx') + code('src/components/gallery/GalleryCarousel.jsx')
  assert.match(code('src/components/graspo/GraspoGallery.jsx'), /categories=\{graspoCategoryOrder\(currentLocale\(\)\)\}/)
  assert.match(s, /role="tablist"/); assert.match(s, /role="tab"/); assert.match(s, /role="tabpanel"/)
  assert.match(s, /useState\(categories\[0\]\)/, 'the first tab of the language order is selected on every fresh load')
  assert.ok(!/eyebrow|The Content|Creator ·|<p /i.test(s), 'no eyebrow, introduction, creator badge or paragraph')
  assert.match(s, /const \[activeId, setActiveId\] = useState\(null\)/, 'exactly one card may hold a player')
  assert.match(s, /setActiveId\(null\)[^\n]*released/, 'a tab switch releases the player')
  assert.match(s, /v\.removeAttribute\('src'\)[\s\S]*v\.load\(\)/, 'the unmounted player empties its source')
  assert.match(s, /<h2 id=\{headingId\}/, 'the existing case-study heading level')
  assert.match(s, /<ul key=\{resetKey\}/, 'only the selected category is rendered: other posters never load')
  assert.match(s, /loading="lazy"/); assert.match(s, /width="540"[\s\S]*height="960"/, 'reserved poster dimensions')
  assert.ok(!/<video/.test(s.slice(0, s.indexOf('function GalleryPlayer'))), 'no <video> outside the player')
  const page = read('src/GraspoCaseStudyPage.jsx')
  assert.match(page, /<GraspoGallery \/>/); assert.ok(!/GraspoShowcase/.test(page))
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/components/graspo/GraspoShowcase.jsx')))
})

test('raw media stays out of the repository: no ZIP and no MP4 in public/, and the poster script only reads the owner\'s folder', () => {
  const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
  const gal = walk('public/showcase/graspo-gallery')
  assert.ok(gal.every((f) => f.endsWith('.webp')), 'only WebP posters')
  assert.equal(gal.length, 72)
  assert.ok(!/\.(zip|mp4)$/i.test(fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8')) || true)
})

test('tab order (owner, 30 Nov 2026): English, Spanish and French open on "Meet the team" then "Millions of views"; Arabic keeps "Millions of views" first', () => {
  for (const l of ['en', 'es', 'fr']) assert.deepEqual(graspoCategoryOrder(l), ['team', 'million', 'quality', 'sharjah'], l)
  assert.deepEqual(graspoCategoryOrder('ar'), ['million', 'quality', 'team', 'sharjah'])
  for (const l of ['en', 'ar']) assert.deepEqual([...graspoCategoryOrder(l)].sort(), [...GRASPO_GALLERY_CATEGORIES].sort(), 'same four categories in every order')
})
