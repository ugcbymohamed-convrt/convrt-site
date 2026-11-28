// Run with: node --test tests/mobile-founder.test.mjs
// Founder Experience on a phone (owner request, Nov 2026, after testing on a physical iPhone): below 640 px ONE video at a time on the lit platform, arrows outside the frame, counter and dots, swipe,
// one player at a time; the desktop rotary is untouched. Plus the fullscreen detection bug found on the same device. Browser behavior (real iPhone) is on the owner's checklist; everything here is pinned
// source structure, server-rendered markup and pure functions.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { stepOfArrow, stepOfSwipe } from '../src/lib/rtl.js'
import { fullscreenMode, enterFullscreen } from '../src/lib/fullscreen.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const stage = read('src/components/home/MobileFounderStage.jsx')
const show = read('src/components/home/IndustryShowcase.jsx')

test('phone stage: one video frame, no neighbours, no 3D, the frame keeps the video aspect ratio', () => {
  assert.equal((stage.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').match(/<video[\s>]/g) || []).length, 1, 'exactly one <video> element exists in the stage')
  assert.match(stage, /const ref = useRef\(null\) \/\/ THE one <video>/, 'it persists and changes source, so a tap can start it inside the gesture')
  assert.match(stage, /stream\.current\?\.destroy\(\); stream\.current = null\s+v\.pause\(\); v\.removeAttribute\('src'\)/, 'moving on destroys the outgoing stream and pauses the element in the same call: no stale audio')
  assert.ok(!/perspective|rotateY|preserve-3d|poseFor|requestAnimationFrame/.test(stage.replace(/\/\*[\s\S]*?\*\//g, '')), 'no 3D scene, no orbit maths, no per-frame JavaScript')
  assert.match(stage, /aspect-video/, 'landscape videos (French FIXD) get a horizontal 16:9 frame'); assert.match(stage, /aspect-\[9\/16\]/, 'vertical videos keep 9:16')
  assert.match(stage, /landscape \? 'min\(66vw, 320px\)' : 'min\(50vw, 220px\)'/, 'sizes leave generous space around the frame')
})

test('phone stage: arrows outside the frame, a real counter, one dot per video, swipe that leaves vertical scrolling and seeking alone', () => {
  assert.match(stage, /justify-between px-2/, 'arrows sit at the screen edges, in the gutters beside the frame (the frame is 50 vw wide)')
  assert.match(stage, /\{index \+ 1\}<\/span> \/ \{n\}/, 'the counter is "n / total" from the real number of videos')
  assert.match(stage, /items\.map\(\(it, i\) => \(/, 'one dot per video')
  assert.match(stage, /touch-pan-y/, 'vertical scrolling stays native')
  assert.match(stage, /Math\.abs\(mx\) > 45 && Math\.abs\(mx\) > 1\.5 \* Math\.abs\(my\)/, 'only a clearly horizontal swipe counts')
  assert.match(stage, /e\.target\.closest\('input'\) \? null/, 'a drag on the seek bar is never a swipe')
  const ctl = read('src/components/ugc/CreatorVideoStage.jsx')
  assert.match(ctl, /className=\{`absolute inset-x-3 bottom-3\.5 z-20 md:inset-x-4 md:bottom-5 \$\{barClass\}`\.trim\(\)\} onPointerDown=\{\(e\) => e\.stopPropagation\(\)\}/, 'the shared player bar stops pointer events: seeking can never start a swipe')
})

test('phone stage: RTL (Arabic): the arrow on the left is "next", a swipe to the right is "next", the dots run right to left, the counter stays "1 / 3"', () => {
  assert.equal(stepOfArrow('ArrowLeft', true), 1); assert.equal(stepOfArrow('ArrowRight', true), -1)
  assert.equal(stepOfArrow('ArrowLeft', false), -1); assert.equal(stepOfArrow('ArrowRight', false), 1)
  assert.equal(stepOfSwipe(80, true), 1, 'RTL: dragging right reveals the next video'); assert.equal(stepOfSwipe(-80, true), -1)
  assert.equal(stepOfSwipe(-80, false), 1, 'LTR: dragging left reveals the next video')
  assert.match(stage, /const prevStep = stepOfArrow\('ArrowLeft'\); const nextStep = stepOfArrow\('ArrowRight'\)/, 'both arrows follow the reading direction')
  assert.match(stage, /rtl \? tr\('Next video'\) : tr\('Previous video'\)/, 'the left arrow is announced as "next" in Arabic')
  assert.match(stage, /<div dir="ltr" className="pointer-events-none absolute inset-x-0 top-1\/2/, 'the arrow rail is laid out physically (left / right), the meaning follows the language')
  assert.match(stage, /<p dir="ltr"[^>]*>[\s\S]*?\{index \+ 1\}/, 'the counter reads 1 / 3 in every language')
})

test('phone stage: performance rules: the video element exists only in the browser and without a source; nothing streams until started or reached; off screen pauses; late play() is refused', () => {
  assert.match(stage, /\{mounted && <video /, 'the server HTML is posters only')
  assert.match(stage, /preload="none"/)
  assert.match(stage, /const \[armed, setArmed\] = useState\(false\)/, 'nothing is attached until the stage is reached or the visitor starts it')
  assert.match(stage, /if \(auto && !inViewRef\.current\) return/, 'an automatic start never begins off screen'); assert.match(stage, /if \(!inView\) \{ if \(armed\) v\.pause\(\); return \}/, 'pauses when the stage leaves the screen')
  assert.match(stage, /h\.destroy\(\)/, 'the stream is destroyed when the source changes'); assert.match(stage, /stream\.current\?\.destroy\(\); stream\.current = null \}/, 'and when the stage unmounts')
  assert.match(stage, /className="absolute inset-0 h-full w-full bg-black object-cover" \/>/, 'the video is never opacity 0 (WebKit on iPhone presents no frames for a fully transparent video: a frozen picture with sound)')
  assert.match(stage, /autoPlayOnView && autoAllowed/, 'reduced motion and data saver never autoplay')
  assert.match(stage, /frame\.current\?\.animate\?\.\(\[\{ opacity: 0, transform: `translate3d\(\$\{dx\}px,0,0\) scale\(0\.97\)` \}, \{ opacity: 1, transform: 'none' \}\]/, 'the incoming frame: one transform + opacity animation, no layout'); assert.match(stage, /prefers-reduced-motion: reduce/, 'reduced motion: no animation')
})

test('founder section: the desktop rotary is unchanged and not rendered on a phone; both forms are in the server HTML; the selector follows the phone stage with real spacing', () => {
  assert.match(show, /\{form !== 'phone' && \(\s*<div className="relative -mt-3 flex justify-center overflow-hidden pt-10 max-sm:hidden">/, 'desktop scene: same wrapper as before, hidden below 640 px and removed on phones')
  assert.match(show, /\{form !== 'wide' && \(\s*<div className=\{`relative mt-4 sm:hidden/, 'phone stage: shown below 640 px only')
  assert.match(show, /window\.matchMedia\('\(max-width: 639\.98px\)'\)/)
  assert.match(show, /<RotaryStage key=\{shown\.id\} autoPlayOnView=\{es \|\| !visitorChose\} autoAll=\{es\} landscape=\{landscape\}/, 'the rotary receives the same props as before')
  assert.match(show, /mx-auto mt-7 w-full[^"]*sm:-mt-\[min\(max\(11\.7vw,105px\),150px\)\]/, 'phones: spacing under the platform; 640 px and up: the original overlap')
  assert.match(show, /'aria-controls': form === 'phone' \? 'showcase-panel-mobile' : 'showcase-panel'/)
  const rotary = read('src/components/home/RotaryStage.jsx')
  assert.ok(!/sm:hidden/.test(rotary), 'RotaryStage is the desktop scene only')
  assert.match(show, /<ShowcaseCtas \/>/, 'the CTAs, brand selector, logos and labels are the same components')
})

// ── the fullscreen button was missing on a real iPhone ──────────────────────────────────────────────────────────────
test('fullscreen on a real iPhone: the button is drawn before any stream exists (webkitSupportsFullscreen is false until metadata loads), and the tap handles metadata', async () => {
  // an iPhone <video> before a source is attached
  const iphone = () => ({ webkitEnterFullscreen() { this.entered = true }, webkitSupportsFullscreen: false, readyState: 0 })
  assert.equal(fullscreenMode(iphone(), { fullscreenEnabled: false, webkitFullscreenEnabled: false }), 'ios')
  const v = iphone()
  assert.equal(await enterFullscreen(v, {}), false, 'no metadata yet: refused cleanly, the player attaches the stream and retries when metadata arrives')
  v.readyState = 4; v.webkitSupportsFullscreen = true
  assert.equal(await enterFullscreen(v, {}), true); assert.equal(v.entered, true)
  // an iPad / newer iPhone that advertises the element API and then refuses it for a <video>: falls back to the video-only API
  const odd = { requestFullscreen: async () => { throw new Error('NotSupported') }, webkitEnterFullscreen() { this.entered = true }, readyState: 4, controls: false }
  assert.equal(await enterFullscreen(odd, { fullscreenEnabled: true }), true); assert.equal(odd.entered, true)
  const lib = read('src/lib/fullscreen.js')
  assert.ok(!/webkitSupportsFullscreen\s*!==\s*false/.test(lib.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'detection no longer consults webkitSupportsFullscreen')
})

test('fullscreen button placement: hero corner button is visible before the video starts (the phone stage and the hero), 44 px target; VSL button is permanent; no fullscreen control sits in a fading group', () => {
  const ctl = read('src/components/ugc/CreatorVideoStage.jsx')
  assert.match(ctl, /fsAlways \? '' : barClass/, 'a caller can keep the corner button visible before the stream is started')
  assert.match(stage, /fullscreen=\{fullscreen\} fsAlways/, 'the phone stage shows it from the first moment')
  const vsl = read('src/components/scale/VslControls.jsx')
  assert.match(vsl, /Fullscreen: always visible while the video runs/, 'VSL: its own always-visible pill')
  assert.match(vsl, /size="lg"/)
  for (const f of ['src/components/ourwork/VideoLightbox.jsx', 'src/components/CaseStudies.jsx', 'src/components/graspo/GraspoShowcase.jsx', 'src/components/elyon/ElyonShowcase.jsx', 'src/components/scale/ScaleCreativeShowcase.jsx']) {
    assert.match(read(f), /before:absolute before:-inset-(1|1\.5) before:content-\['']/, `${f}: touch target extended to 44 px`)
  }
})

test('rotating headline word: same roll in every language; baseline aligned in Safari (clip-path, never overflow:hidden/clip on the slot)', () => {
  const css = read('src/index.css'); const hero = read('src/components/Hero.jsx')
  assert.match(css, /\.ugc-reel \{[^}]*overflow: visible; clip-path: inset\(0 -2em\); vertical-align: baseline; margin-block: -0\.045em/, 'every language: horizontal window open so a word is never cut to "S" mid-roll; baseline-aligned')
  assert.match(hero, /overflow-visible \[clip-path:inset\(-0\.7em_-0\.35em_0_-0\.35em\)\]/, 'home: the slot no longer uses an overflow clip (WebKit lifted the word above the line)')
  assert.ok(!/overflow-clip/.test(hero.slice(hero.indexOf('function RotatingWord'))), 'no overflow clip on the rotating word')
})
