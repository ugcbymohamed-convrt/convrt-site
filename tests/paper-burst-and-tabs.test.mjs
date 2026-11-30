import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { translate } from '../src/i18n/tr.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
const page = (p) => read(`dist${p}/index.html`)

/* ── the Graspo hero's paper burst (owner, 30 Nov 2026 and 1 Dec 2026) ── */
test('the Graspo hero draws a stack for phones (under the buttons) and one for desktop (right margin), and ONE two-layer burst scene, never mirrored in Arabic', () => {
  const hero = read('src/components/graspo/GraspoHero.jsx')
  assert.equal((hero.match(/<GraspoHeroScene \/>/g) || []).length, 1)
  assert.equal((hero.match(/<GraspoPile \/>/g) || []).length, 1)
  assert.match(hero, /currentLocale\(\) === 'ar' \? <div dir="ltr" className="contents">/, 'a left-to-right island, as before')
  for (const p of ['/case-studies/graspo', '/es/case-studies/graspo', '/fr/case-studies/graspo', '/ar/case-studies/graspo']) {
    const s = page(p)
    assert.equal((s.match(/data-paper-pile/g) || []).length, 2, `${p}: the phone stack and the desktop stack are prerendered (they reserve their space, no layout shift)`)
    assert.ok(/<div(?=[^>]*data-paper-pile)(?=[^>]*xl:hidden)[^>]*>/.test(s), `${p}: the in-flow stack is hidden from 1280 px`)
    assert.equal((s.match(/class="pointer-events-none absolute inset-0 z-(?:0|20)"/g) || []).length, 2, `${p}: far layer (behind the text) and near layer (in front)`)
  }
})

test('the burst: A4 sheets only, a CMYK bar on every page, 26 sheets, and a gentle fade-out so nothing stays on the page', () => {
  const src = read('src/components/graspo/GraspoHeroScene.jsx')
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '')
  assert.match(code, /FAR = CAST\.filter/, 'far layer')
  assert.match(code, /for \(let c = 0; c < 5; c\+\+\) for \(let b = 0; b < 3; b\+\+\)/, 'the far field is stratified over the whole frame (5 x 3 cells, one dropped = 14 sheets)')
  assert.match(code, /for \(let i = 0; i < 12; i\+\+\)/, 'twelve bright near sheets')
  assert.ok(!/clipPath|polygon|shard|shatter/i.test(code), 'no triangles or shards: every flying piece is a whole A4 page')
  assert.equal((code.match(/aspectRatio: '210 \/ 297'/g) || []).length >= 2, true, 'A4 proportions (210 x 297)')
  assert.match(code, /#00AEEF/); assert.match(code, /#EC008C/); assert.match(code, /#FFE000/); assert.match(code, /#111111/)
  assert.match(code, /<CmykBar \/>\n      <div aria-hidden="true" className="absolute inset-x-0 top-1\/2/, 'the colour bar is on every flying sheet (Face)')
  assert.match(code, /i === 5 && <CmykBar \/>/, 'and on the stack\'s top sheet')
  assert.match(code, /const FADE_FROM = 0\.56/); assert.match(code, /const FADE_TO = 0\.98/)
  assert.match(code, /const f = 1 - smooth\(remap\(p, FADE_FROM, FADE_TO\)\)/, 'the whole scene fades out smoothly over the last part of the trip')
  assert.match(code, /f <= 0\.001 \|\| p <= 0/, 'faded sheets are hidden (no paint, no cost)')
  assert.match(code, /sheetsEl\.style\.opacity = f/, 'the spent stack fades too')
  assert.ok(/alpha: pick\(0\.1, 0\.22\)/.test(code), 'far sheets end at 10-22 % opacity so the grey copy keeps its contrast')
  assert.ok(!/filter:|blur\(|<canvas|<img|new Image/.test(code), 'no filters, blur, canvas or images: transforms and opacity only')
  assert.match(code, /aria-hidden="true"/); assert.match(code, /pointer-events-none/)
  assert.match(code, /if \(reducedMotion\) return undefined/, 'no flying sheets under reduced motion')
  assert.match(code, /xl:hidden/); assert.match(code, /hidden xl:block/, 'phone stack below 1280 px, desktop stack from 1280 px')
  assert.match(code, /left: 'calc\(\(3 \* 100% \+ 960px\) \/ 4\)'/, 'the desktop stack stands in the right-hand margin (inline, so it is not mirrored in Arabic)')
  assert.match(code, /find\(\(e\) => e\.getClientRects\(\)\.length > 0\)/, 'the scene reads whichever stack is visible')
  assert.ok(!/useScrollDriver\(/.test(code), 'its own viewport-gated driver (listeners only while the hero is near the screen)')
  assert.match(code, /rootMargin: '40% 0px'/)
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
