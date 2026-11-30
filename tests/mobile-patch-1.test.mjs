// Run with: node --test tests/mobile-patch-1.test.mjs
// Follow-up mobile patch (Nov 2026), on top of production 4c55e01: the menu after scrolling, hero side videos that start by themselves and show moving frames from the start, Founder Experience playback and
// transitions, full screen on touch devices only, one highlighted-word animation on phones, the Arabic menu labels. All revisions are for phones and tablets; desktop rendering is unchanged except the two
// items the owner named for desktop (no full-screen button, the Arabic menu labels). Browser behavior (real iPhone) is on the owner's checklist; everything here is pinned structure and pure logic.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SERVICE_GROUP_LABELS } from '../src/i18n/menu.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

test('Arabic menu labels are exactly the owner\'s, in the one shared string (mobile and desktop read it)', () => {
  assert.equal(SERVICE_GROUP_LABELS.ar.paid, 'إعلانات سوشل ميديا مدفوعة')
  assert.equal(SERVICE_GROUP_LABELS.ar.organic, 'محتوى سوشل ميديا عضوي')
  const nav = read('src/components/Nav.jsx')
  assert.equal((nav.match(/groupLabels\.paid/g) || []).length, 2, 'desktop dropdown and mobile menu')
  assert.equal((nav.match(/groupLabels\.organic/g) || []).length, 2)
  for (const l of ['en', 'es', 'fr']) assert.ok(SERVICE_GROUP_LABELS[l].paid && SERVICE_GROUP_LABELS[l].organic, `${l} unchanged`)
  assert.deepEqual(Object.keys(SERVICE_GROUP_LABELS), ['en', 'es', 'fr', 'ar'])
})

test('mobile menu: a full-screen dialog with its own close bar; no scroll lock on html/body; position restored on close; links navigate', () => {
  const s = code('src/components/Nav.jsx')
  assert.match(s, /role="dialog" aria-modal="true"/); assert.match(s, /fixed inset-0 z-\[60\]/); assert.match(s, /100dvh/)
  assert.match(s, /env\(safe-area-inset-top/); assert.match(s, /ref=\{closeRef\}/)
  assert.ok(!/documentElement\.style\.overflow|body\.style\.overflow|html\.style\.overflow/.test(s), 'the lock that moved the sticky header out of view is gone')
  assert.match(s, /window\.scrollTo\(0, y0\)/); assert.match(s, /!navigatingRef\.current/)
  assert.match(s, /if \(e\.key === 'Escape'\)/); assert.match(s, /overscroll-contain/)
  assert.ok((s.match(/onClick=\{leave\}|onNavigate=\{leave\}/g) || []).length >= 5, 'every link in the menu goes through leave()')
})

test('hero side videos: a selection starts the chosen video inside the gesture, whatever the autoplay default; frames are never hidden behind opacity 0', () => {
  const s = code('src/components/ugc/CreatorVideoStage.jsx')
  assert.match(s, /starters\.current\[id\]\?\.\(\)/, 'select() calls the starter synchronously, inside the tap')
  assert.match(s, /setUserIntent\(true\)/, 'a selection is the visitor\'s own request to play (reduced motion / data saver only stop the automatic start)')
  assert.match(s, /starters\.current\[item\.id\] = \(\) => \{[\s\S]*?ensureSource\(\)[\s\S]*?v\.muted = mutedRef\.current[\s\S]*?v\.play\(\)/, 'attach, apply the visitor\'s sound choice, play(): one synchronous sequence')
  assert.ok(!/health\.ready \? 'opacity-100' : 'opacity-0'/.test(s), 'the video is never opacity 0: WebKit on iPhone presents no frames for it (frozen picture, running audio)')
  assert.match(s, /const ensureSource = useCallback/, 'one attach function for the effect and the gesture')
  const rot = code('src/components/home/RotaryStage.jsx')
  assert.match(rot, /className="absolute inset-0 h-full w-full object-cover" \/>/, 'the desktop rotary video is not hidden either')
  assert.ok(!/health\.ready \? 'opacity-100' : 'opacity-0'/.test(rot))
})

test('Founder phone stage: one persistent <video>; a tap attaches and plays synchronously; the outgoing stream is destroyed in the same call; transitions guided by the arrow, RTL-aware, reduced-motion aware', () => {
  const s = code('src/components/home/MobileFounderStage.jsx')
  assert.match(s, /const go = useCallback\(\(target, step\) => \{/); assert.match(s, /indexRef\.current = t\s+setIndex\(t\)[\s\S]*?startItem\(itemAt\(t\)\)/, 'state and playback change in the same call')
  assert.match(s, /drawImage\(v, 0, 0\)/, 'the frame that swings away holds a still of what was playing (no second video, no audio)')
  assert.match(s, /prefers-reduced-motion: reduce/)
  assert.match(s, /STACK_EASE = 'cubic-bezier\(0\.22, 0\.9, 0\.24, 1\)'/, 'one ease for every frame of the deck')
  assert.match(s, /const roleOf = \(i, index, n\) =>/, 'front / next / prev / hidden roles of the deck'); assert.match(s, /const d0 = rtl \? -1 : 1/, 'the side "next" stands on mirrors in Arabic, like the arrows')
  assert.match(s, /run\(frameRef\.current, \[/, 'the live frame grows out of the slot it stood in'); assert.match(s, /if \(o === 'front'\) \{ \/\/ the old front frame swings out/, 'the old front frame swings out to the side of its new slot')
  assert.ok(!/GhostScreen|clipPath/.test(s), 'the old slide-and-wipe transition is gone')
  assert.ok(!/setPlaying\(false\); setProgress\(0\)/.test(s), 'the play state is kept across a switch: no play button flashes between two videos')
  assert.ok(!/disabled=/.test(s), 'the arrows are never disabled during a transition')
  assert.match(s, /new Image\(\); im\.src = posterFor\(it\)/, 'every poster is decoded before it is needed: a screen never slides in blank')
})

test('full screen is a touch-device feature: hook, VSL controls and native controls', async () => {
  const lib = read('src/lib/fullscreen.js')
  assert.match(lib, /export const isTouchDevice = \(\) =>[\s\S]*?\(pointer: coarse\)[\s\S]*?\(hover: none\)/, 'decided by the input device, not the window width')
  assert.match(code('src/components/ugc/creatorVideo.jsx'), /setSupported\(isTouchDevice\(\) && \(fallbackRef \? true : fullscreenMode\(v\) !== 'none'\)\)/)
  assert.match(code('src/components/scale/VslControls.jsx'), /\{touch && <div className="absolute left-3 top-3/)
  for (const f of ['src/components/blog/ArticleBody.jsx', 'src/components/creator/PlayerModal.jsx', 'src/components/ugc/UgcWork.jsx']) assert.match(code(f), /trimDesktopNativeControls/, f)
  // behaviour of the pure helper with a fake window
  const attrs = {}
  const video = { setAttribute: (k, v) => { attrs[k] = v } }
  globalThis.window = { matchMedia: (q) => ({ matches: false }) }
  const { trimDesktopNativeControls, isTouchDevice } = await import('../src/lib/fullscreen.js')
  assert.equal(isTouchDevice(), false); trimDesktopNativeControls(video); assert.equal(attrs.controlsList, 'nofullscreen', 'desktop: the browser\'s own full-screen button is removed')
  globalThis.window = { matchMedia: (q) => ({ matches: /coarse/.test(q) }) }
  const v2 = { setAttribute: () => { throw new Error('touch devices keep native controls') } }
  assert.equal(isTouchDevice(), true); trimDesktopNativeControls(v2)
  delete globalThis.window
})

test('highlighted headline word: phones and tablets use the reference roll (the Arabic service-page component), no decorative underline; desktop markup is unchanged', () => {
  const hero = code('src/components/Hero.jsx'); const ugc = read('src/components/ugc/UgcHero.jsx')
  assert.match(ugc, /export function ReelWord\(\{ words: ROTATING, sizer, center = false, suffix = '\.' \}\)/, 'one component, shared')
  assert.match(hero, /import \{ ReelWord \} from '\.\/ugc\/UgcHero\.jsx'/)
  assert.match(hero, /matchMedia\('\(max-width: 1023\.98px\)'\)/); assert.match(hero, /if \(phone\) return <ReelWord words=\{words\} sizer=\{widest\} suffix="" center \/>/)
  // the underline exists only in the desktop branch (after the early return), and the reel has none
  const after = hero.slice(hero.indexOf('if (phone) return'))
  assert.match(after, /-bottom-\[0\.04em\] h-\[0\.08em\] rounded-full bg-lime/, 'desktop keeps its original underline')
  assert.ok(!/underline|border-b|-bottom-/.test(ugc.slice(ugc.indexOf('export function ReelWord'), ugc.indexOf('function Headline'))), 'the reference component draws no underline')
  assert.match(read('src/index.css'), /\.ugc-reel-track\.is-rolling \{ transform: translate3d\(0, -50%, 0\); transition: transform 640ms cubic-bezier\(0\.62, 0, 0\.2, 1\.1\); \}/, 'the reference timing and easing, unchanged')
})
