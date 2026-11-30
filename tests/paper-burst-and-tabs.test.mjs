import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { translate } from '../src/i18n/tr.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const page = (p) => read(`dist${p}/index.html`)

/* ── the Graspo hero's paper burst (owner, 30 Nov 2026) ── */
test('the Graspo hero draws ONE stack under the buttons and ONE two-layer burst scene, never mirrored in Arabic', () => {
  const hero = read('src/components/graspo/GraspoHero.jsx')
  assert.equal((hero.match(/<GraspoHeroScene \/>/g) || []).length, 1)
  assert.equal((hero.match(/<GraspoPile \/>/g) || []).length, 1)
  assert.match(hero, /currentLocale\(\) === 'ar' \? <div dir="ltr" className="contents">/, 'a left-to-right island, as before')
  for (const p of ['/case-studies/graspo', '/es/case-studies/graspo', '/fr/case-studies/graspo', '/ar/case-studies/graspo']) {
    const s = page(p)
    assert.equal((s.match(/data-paper-pile/g) || []).length, 1, `${p}: the stack is prerendered (it reserves the space, no layout shift)`)
    assert.equal((s.match(/class="pointer-events-none absolute inset-0 z-(?:0|20)"/g) || []).length, 2, `${p}: far layer (behind the text) and near layer (in front)`)
  }
})

test('the burst is a full-hero spectacle that stays cheap and safe', () => {
  const src = read('src/components/graspo/GraspoHeroScene.jsx')
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(code, /FAR = CAST\.filter/, 'far layer')
  assert.match(code, /for \(let c = 0; c < 5; c\+\+\) for \(let b = 0; b < 3; b\+\+\)/, 'the far field is stratified over the whole frame (5 x 3 cells, one dropped = 14 sheets)')
  assert.match(code, /for \(let i = 0; i < 7; i\+\+\)/, 'seven bright sheets')
  assert.match(code, /for \(let i = 0; i < 3; i\+\+\)/, 'three shattered sheets')
  assert.match(code, /ring\.map\(/, 'shards: polygons around an inner point')
  assert.match(code, /clipPath: s\.poly/)
  assert.ok(/alpha: pick\(0\.1, 0\.22\)/.test(code), 'far sheets end at 10-22 % opacity so the grey copy keeps its contrast')
  assert.ok(!/filter:|blur\(|<canvas|<img|new Image/.test(code), 'no filters, blur, canvas or images: transforms and opacity only')
  assert.match(code, /pointer-events-none/)
  assert.match(code, /aria-hidden="true"/)
  assert.match(code, /disabled: reducedMotion/, 'no scroll animation under reduced motion')
  assert.match(code, /render\(1, 1\)/, 'reduced motion: the finished composition is drawn once')
  assert.match(code, /viewportRange: \[0\.95, 0\.1\]/, 'linked to the stack\'s position on screen')
  assert.ok(!/addEventListener\('scroll'/.test(code), 'scrolling goes through the shared, viewport-gated scroll driver')
})

/* ── the category tabs: two per row on a phone, in every language (owner, 30 Nov 2026) ── */
test('the gallery tabs are a 2 x 2 grid below the desktop breakpoint and one row from it', () => {
  const s = read('src/components/gallery/CategoryGallery.jsx')
  assert.match(s, /grid max-w-\[26rem\] grid-cols-2 gap-2/)
  assert.match(s, /lg:flex lg:max-w-none lg:flex-wrap/)
  assert.match(s, /px-2\.5 py-2 text-center text-\[13px\]/)
})

test('every tab name is short enough for one line in a half-width cell at 320 px, in four languages', () => {
  const sets = {
    elyon: ['Lifestyle & social', 'Street interviews', 'Comparisons', 'Discount offers'],
    graspo: ['Meet the team', 'Millions of views', 'Print expertise', 'Sharjah Book Fair'],
  }
  for (const keys of Object.values(sets)) for (const loc of ['en', 'es', 'fr', 'ar']) for (const k of keys) {
    const label = translate(loc, k).replace(/ /g, ' ')
    assert.ok(label.length <= (loc === 'ar' ? 21 : 19), `${loc}: "${label}" (${label.length} characters)`)
  }
})
