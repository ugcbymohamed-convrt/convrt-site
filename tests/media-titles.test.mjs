// Run with: node --test tests/media-titles.test.mjs
// Video titles (30 Nov 2026, src/content/mediaTitles.js, docs/image-alt-text.md): every clip has ONE specific title in all four languages, and the same clip has the same title wherever it appears.
import test from 'node:test'
import assert from 'node:assert/strict'
import { MEDIA_TITLES, MEDIA_TITLE_ALIASES, mediaTitle } from '../src/content/mediaTitles.js'
import { GRASPO_GALLERY } from '../src/content/graspoGallery.js'
import { ELYON_GALLERY } from '../src/content/elyonGallery.js'
import { PORTFOLIO } from '../src/content/portfolio.js'
import { HOME_HERO, HOME_HERO_ES, HOME_HERO_FR, HOME_HERO_AR } from '../src/content/homeHero.js'

const LOCALES = ['en', 'es', 'fr', 'ar']
const GENERIC = /(\bexample\s*\d+|\bcreative\s*\d+\b|\bvideo\s*\d+\b|\(\d+\)|\b\d+\s*\/\s*\d+\b|creative preview|^\s*فيديو عضوي)/i

test('every Graspo gallery clip has a title in en, es, fr and ar', () => {
  for (const v of GRASPO_GALLERY) {
    assert.ok(MEDIA_TITLES[v.stream], `${v.id} (${v.stream}) has no entry in MEDIA_TITLES`)
    for (const l of LOCALES) assert.ok(MEDIA_TITLES[v.stream][l]?.trim().length > 8, `${v.id}: no ${l} title`)
  }
})

test('every Elyon gallery clip has an accessible name in en, es, fr and ar (invisible: no title is drawn on an Elyon card)', () => {
  for (const v of ELYON_GALLERY) {
    assert.ok(MEDIA_TITLES[v.stream], `${v.id} (${v.stream}) has no entry in MEDIA_TITLES`)
    for (const l of LOCALES) assert.ok(MEDIA_TITLES[v.stream][l]?.trim().length > 8, `${v.id}: no ${l} name`)
  }
})

test('titles are specific: no numbering, no "example N", no category-and-position label, unique within a language', () => {
  for (const l of LOCALES) {
    const seen = new Map()
    for (const [id, t] of Object.entries(MEDIA_TITLES)) {
      assert.ok(!GENERIC.test(t[l]), `${id} (${l}): "${t[l]}" reads as a generic label`)
      assert.ok(!/[$€£]|\bUSD\b|\bEUR\b|\bAED\b|\bSAR\b/.test(t[l]), `${id} (${l}): no typed currency amount in a title`)
      assert.ok(t[l].length <= 100, `${id} (${l}): a title is a short phrase`)
      assert.ok(!seen.has(t[l]), `${id} and ${seen.get(t[l])} share the ${l} title "${t[l]}"`)
      seen.set(t[l], id)
    }
  }
})

test('titles are written in their own language (Arabic has Arabic letters; Spanish and French differ from English)', () => {
  for (const [id, t] of Object.entries(MEDIA_TITLES)) {
    assert.match(t.ar, /[؀-ۿ]/, `${id}: the Arabic title has no Arabic letters`)
    assert.notEqual(t.es, t.en, `${id}: Spanish title is the English one`)
    assert.notEqual(t.fr, t.en, `${id}: French title is the English one`)
  }
})

test('no guest name from a caption is repeated in a title', () => {
  // The on-screen name tags of two Sharjah Book Fair guests are never copied (owner rule: no invented or repeated guest names).
  for (const t of Object.values(MEDIA_TITLES)) for (const l of LOCALES) assert.ok(!/زيودي|Zeyoudi|Zayoudi|Jamal|جمال/i.test(t[l]), t[l])
})

test('the /scale previews (separate uploads) resolve to titles through their aliases', () => {
  for (const [alias, target] of Object.entries(MEDIA_TITLE_ALIASES)) {
    assert.ok(MEDIA_TITLES[target], `alias ${alias} points at an unknown clip`)
    assert.equal(mediaTitle(alias, 'en'), MEDIA_TITLES[target].en)
  }
  assert.equal(mediaTitle('0000', 'en'), '', 'an unknown clip has no title (callers must not invent one)')
})

test('the same Stream clip has the same words wherever it is listed (homepage hero = portfolio, Arabic Graspo entries = the shared titles)', () => {
  const byStream = new Map(PORTFOLIO.filter((p) => p.source?.cloudflareId).map((p) => [p.source.cloudflareId, p]))
  for (const h of HOME_HERO) {
    const p = byStream.get(h.source.cloudflareId)
    if (p) assert.equal(h.caption, p.caption, `home hero ${h.id} and portfolio ${p.id} name the same clip differently`)
  }
  for (const p of PORTFOLIO.filter((x) => x.languages?.includes('ar') && MEDIA_TITLES[x.source?.cloudflareId])) {
    assert.equal(p.title, MEDIA_TITLES[p.source.cloudflareId].ar, `${p.id}: Arabic title differs from the shared one`)
  }
  for (const p of PORTFOLIO.filter((x) => /^showcase-(graspo|elyon)-/.test(x.id))) {
    assert.equal(p.caption, `${MEDIA_TITLES[p.source.cloudflareId].en}.`, p.id)
  }
})

test('no homepage hero, showcase or service-page video keeps a generic placeholder name', () => {
  const GENERIC_NAMES = /(UGC ad example|Creator-led UGC ad example|(Adscale|Elyon Dubai|Graspo) creative \d)/i
  const items = [...HOME_HERO, ...HOME_HERO_ES, ...HOME_HERO_FR, ...HOME_HERO_AR, ...PORTFOLIO]
  const bad = items.filter((i) => GENERIC_NAMES.test(`${i.title ?? ''} ${i.caption ?? ''}`)).map((i) => `${i.id}: ${i.title ?? i.caption}`)
  assert.deepEqual(bad, [])
})
