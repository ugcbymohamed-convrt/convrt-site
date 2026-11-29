// Run with: node --test tests/mobile-patch-3.test.mjs
// Mobile round 3 (Nov 2026): blank lower sections (shared reveal controller), Creator Showcase first-load and tap, the stacked Founder deck, the rolling headline's hold time and its 320 px layout.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { whenNear } from '../src/lib/useReveal.js'
import { holdForWord } from '../src/lib/rollTiming.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

test('reveal controller: content is visible without a viewport (server render, tests); the hook starts visible; three independent triggers; reduced motion shows everything', () => {
  let fired = 0
  whenNear({}, () => { fired += 1 }) // no window here: nothing to measure, so the block is shown at once
  assert.equal(fired, 1)
  const s = code('src/lib/useReveal.js')
  assert.match(s, /export function useReveal\(\{ initial = true, ahead = AHEAD \} = \{\}\)/, 'visible in the server HTML and the first client render by default')
  assert.match(s, /const AHEAD = 0\.45/, 'a block is revealed before it arrives, not after')
  assert.match(s, /return r\.top < vh \* \(1 \+ ahead\)/, 'a block above the fold or already scrolled past is shown, never left hidden behind the visitor')
  assert.match(s, /new IntersectionObserver\(/); assert.match(s, /on\(window, 'scroll'/); assert.match(s, /setInterval\(sweep, 200\)/, 'observer + scroll/resize/pageshow/hashchange check + a sweep while anything is hidden')
  assert.match(s, /prefers-reduced-motion: reduce/); assert.match(s, /\{ setVisible\(true\); return undefined \}/)
})

test('every scroll-reveal in the site goes through the controller (no section hides itself behind its own observer)', () => {
  const reveal = code('src/components/roadmap/shared.jsx')
  assert.match(reveal, /import \{ whenNear \} from '\.\.\/\.\.\/lib\/useReveal\.js'/); assert.match(reveal, /return whenNear\(el, \(\) => setState\('shown'\), ahead\)/)
  assert.ok(!/new IntersectionObserver/.test(reveal), 'Reveal has no observer of its own')
  assert.match(reveal, /Math\.min\(delay, 120\)/, 'a stagger never delays a block by more than 120 ms')
  for (const f of ['Services', 'Testimonials', 'FAQ', 'FinalCTA', 'FreeVideoOffer', 'HowItWorks', 'scale/ScaleFAQ', 'scale/ScaleFinalCTA', 'scale/ScaleSystem']) {
    const s = code(`src/components/${f}.jsx`)
    assert.match(s, /useReveal/, `${f} uses the shared hook`)
    assert.ok(!/setInView\(true\)|setSeen\(true\)|setVisible\(true\); obs\.disconnect/.test(s), `${f}: no private observer gating its opacity`)
  }
  for (const f of ['GraspoAudience', 'GraspoMetrics', 'GraspoFunnel', 'GraspoDistribution', 'GraspoLeadComposition']) assert.match(code(`src/components/graspo/${f}.jsx`), /const useInView = \(\) => useReveal\(\)/, f)
  assert.match(code('src/components/caseStudies/shared/useInView.js'), /return useReveal\(\)/)
  assert.match(code('src/components/caseStudies/CaseStudyConclusion.jsx'), /whenNear\(el, \(\) => setState\('shown'\)\)/)
  assert.match(read('src/index.css'), /\.reveal-enter \{ animation: reveal-enter 500ms ease-out both; \}/, 'the first-paint entrance is 500 ms')
})

test('Creator Showcase: first row prioritised, the rest low priority, no blur on cards, the player warmed on touch / first scroll without fetching any video', () => {
  const lib = code('src/components/ourwork/PortfolioLibrary.jsx'); const card = code('src/components/ourwork/VideoCard.jsx'); const hls = code('src/lib/hls.js')
  assert.match(lib, /priority=\{i < 2\} low=\{i >= 6\}/)
  assert.match(card, /onPointerDown=\{warmStream\} onFocus=\{warmStream\} onMouseEnter=\{warmStream\}/); assert.ok(!/backdrop-blur/.test(card))
  assert.match(lib, /\['scroll', 'touchstart', 'pointerdown'\]/); assert.match(lib, /conn\?\.saveData \|\| \(conn\?\.effectiveType && conn\.effectiveType !== '4g'\)/, 'never on a data-saver or slow connection')
  assert.match(hls, /export function warmStream\(\)/); assert.match(hls, /if \(!iOS\) loadHls\(\)/, 'iPhone plays HLS natively: only the connection is warmed'); assert.ok(!/fetch\(|\.m3u8/.test(hls.slice(hls.indexOf('export function warmStream'), hls.indexOf('export function startEstimate') > 0 ? hls.indexOf('export function startEstimate') : undefined).split('/* @param')[0]), 'warming downloads no video data')
})

test('Founder deck: roles, mirrored side, one live <video>, posters only behind it, no ghost screen', () => {
  const s = code('src/components/home/MobileFounderStage.jsx')
  assert.match(s, /export const STACK_MS = 640/); assert.match(s, /const SLOT_X = 28/)
  assert.match(s, /const roleOf = \(i, index, n\) => \(i === index \? 'front' : i === \(index \+ 1\) % n \? 'next' : n > 2 && i === \(index - 1 \+ n\) % n \? 'prev' : 'hidden'\)/)
  assert.match(s, /\{mounted && items\.map\(\(it, i\) => \{/, 'the posters behind the live frame exist only in the browser'); assert.match(s, /<video ref=\{ref\} playsInline preload="none"/)
  assert.ok(!/<video[^>]*key=/.test(s) && (s.match(/<video /g) || []).length === 1)
})

test('rolling headline: about a second of hold on phones, longer for longer phrases; the slot never follows the word under 340 px', () => {
  assert.equal(holdForWord('sell'), 1000); assert.equal(holdForWord('convert'), 1000)
  assert.ok(holdForWord('captent l’attention') > 1400 && holdForWord('marquent les esprits') <= 1700, 'a phrase is held longer, capped at 1.7 s')
  assert.equal(holdForWord('sell', true), 1300, 'the first word waits 300 ms longer')
  const hero = code('src/components/ugc/UgcHero.jsx')
  assert.match(hero, /isPhoneWidth\(\) \? holdForWord\(ROTATING\[from\], from === 0\) : from === 0 \? HOLD_BRAND_MS : HOLD_MS/, 'desktop keeps the original timing'); assert.match(hero, /const ROLL_MS = 640/, 'the smooth roll itself is unchanged')
  const slot = code('src/lib/useWordSlot.js')
  assert.match(slot, /setNarrow\(window\.innerWidth < 340\)/); assert.match(slot, /narrow && widths\?\.length \? Math\.max\(\.\.\.widths\) : widths\?\.\[index\]/)
})
