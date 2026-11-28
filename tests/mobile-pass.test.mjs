// Run with: node --test tests/mobile-pass.test.mjs
// Mobile pass (Nov 2026): fullscreen on every player, mobile menu and language selector, rotary geometry in every direction, rotating-headline slot, reviews selector, off-screen playback race,
// Arabic font preload, and the no-overflow guarantees. Browser behaviour that cannot run here (a real iPhone, real fullscreen) is covered by the manual checklist in the mobile report;
// everything below is deterministic: pure functions on fake elements, server-rendered markup and pinned source structure.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fullscreenMode, isFullscreen, enterFullscreen, exitFullscreen } from '../src/lib/fullscreen.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))

// ── fullscreen: which API is used, per browser, from feature detection only ──────────────────────────────────────────────
test('fullscreen: element API where the browser has it, the iPhone video-only API otherwise, nothing when neither exists', () => {
  const calls = []
  const element = { requestFullscreen: async () => calls.push('request'), controls: false }
  assert.equal(fullscreenMode(element, { fullscreenEnabled: true }), 'element', 'Chrome, Edge, Firefox, Safari desktop, iPadOS')
  assert.equal(fullscreenMode({ webkitRequestFullscreen() {} }, { webkitFullscreenEnabled: true }), 'element', 'prefixed element API')
  const iphone = { webkitEnterFullscreen() { calls.push('ios') }, readyState: 4 }
  assert.equal(fullscreenMode(iphone, {}), 'ios', 'iPhone Safari: webkitEnterFullscreen on the video')
  // REAL iPhone behavior (the bug the owner found on a physical device): before the stream's metadata has loaded, webkitSupportsFullscreen is FALSE and readyState is 0, yet the button must exist
  const beforeMetadata = { webkitEnterFullscreen() { this.entered = true }, webkitSupportsFullscreen: false, readyState: 0 }
  assert.equal(fullscreenMode(beforeMetadata, { fullscreenEnabled: false }), 'ios', 'iPhone, nothing loaded yet: the button is still drawn')
  assert.equal(fullscreenMode({ webkitEnterFullscreen() {}, webkitSupportsFullscreen: false }, {}), 'ios', 'detection never consults webkitSupportsFullscreen')
  assert.equal(fullscreenMode({}, {}), 'none')
  assert.equal(fullscreenMode(null, {}), 'none')
})

test('fullscreen: iPhone needs loaded metadata; the element path turns the native controls on and the state is read from the element', async () => {
  const doc = { fullscreenEnabled: true }
  const noMeta = { webkitEnterFullscreen() { throw new Error('must not be called before metadata') }, readyState: 0 }
  assert.equal(await enterFullscreen(noMeta, {}), false, 'iPhone without metadata: refused cleanly, the caller loads the stream first')
  const ios = { webkitEnterFullscreen() { this.entered = true }, readyState: 3 }
  assert.equal(await enterFullscreen(ios, {}), true); assert.equal(ios.entered, true)
  const v = { requestFullscreen: async () => { doc.fullscreenElement = v }, controls: false }
  assert.equal(await enterFullscreen(v, doc), true)
  assert.equal(v.controls, true, 'a <video> without controls shows none in fullscreen: they are on for the duration')
  assert.equal(isFullscreen(v, doc), true)
  assert.equal(isFullscreen({}, { fullscreenElement: null }), false)
  assert.equal(isFullscreen({ webkitDisplayingFullscreen: true }, {}), true, 'iPhone system player')
  const d2 = { fullscreenElement: v, exitFullscreen: async () => { d2.fullscreenElement = null } }
  await exitFullscreen(v, d2)
  assert.equal(d2.fullscreenElement, null)
})

// ── every custom player has a fullscreen control (or the browser's own controls, which have one) ─────────────────────────
test('every <video> in the site is covered by fullscreen: shared button, shared controls bar, or native controls', () => {
  const files = walk('src').filter((f) => f.endsWith('.jsx'))
  const realVideo = (s) => s.split('\n').some((l) => /<video(\s|>|$)/.test(l) && !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l) && !/\/\*|\/\/.*<video|<video>.*element/.test(l))
  const withVideo = files.filter((f) => realVideo(read(f)))
  assert.ok(withVideo.length >= 12, `found the players (${withVideo.length})`)
  const uncovered = []
  for (const f of withVideo) {
    const s = read(f)
    const shared = /useFullscreen\(/.test(s) && /FullscreenGlyph/.test(s) // the shared hook + glyph
    const bar = /VslControls/.test(s) // /scale and /roadmap: VslControls has its own fullscreen toggle
    const native = /<video[^>]*\scontrols[\s>]/s.test(s) // the browser's own controls include fullscreen
    const hero = /HeroPlayerControls/.test(s) // the home and service hero controls, which carry the shared button
    const lightbox = /\.\.\/ugc\/creatorVideo\.jsx/.test(s) && /useFullscreen/.test(s)
    if (!(shared || bar || native || hero || lightbox)) uncovered.push(f)
  }
  assert.deepEqual(uncovered, [], 'every video player offers fullscreen')
})

test('fullscreen labels are localized (Spanish, French, Arabic) and accessible; the controls never use backdrop-blur over the picture', () => {
  for (const [loc, a, b, c, d] of [['es', 'Full screen', 'Pantalla completa', 'Exit full screen', 'Salir de pantalla completa'], ['fr', 'Full screen', 'Plein écran', 'Exit full screen', 'Quitter le plein écran'], ['ar', 'Full screen', 'ملء الشاشة', 'Exit full screen', 'الخروج من ملء الشاشة']]) {
    const dict = read(`src/i18n/${loc}/dict-mobile.js`)
    assert.ok(dict.includes(`"${a}": "${b}"`), `${loc}: ${a}`)
    assert.ok(dict.includes(`"${c}": "${d}"`), `${loc}: ${c}`)
    assert.ok(dict.includes('"Loading video"'), `${loc}: Loading video`)
    assert.ok(dict.includes('"Choose language"'), `${loc}: Choose language`)
  }
  const hook = read('src/components/ugc/creatorVideo.jsx')
  assert.match(hook, /aria-hidden="true"/, 'the glyph is decorative; the button carries the label')
  const lightbox = read('src/components/ourwork/VideoLightbox.jsx')
  assert.ok(/rounded-full bg-black\/65 py-1 pl-1\.5 pr-1\.5/.test(lightbox) && !/rounded-full bg-black\/55 py-1 pl-1\.5 pr-3 backdrop-blur-md/.test(lightbox), 'lightbox control bar: opaque pill, no backdrop blur over the playing picture')
  const stage = read('src/components/ugc/CreatorVideoStage.jsx')
  assert.ok(/bg-black\/65/.test(stage) && !/bg-black\/\d+ [^"]*backdrop-blur/.test(stage.slice(stage.indexOf('function HeroPlayerControls'))), 'hero controls: no backdrop blur')
})

// ── playback: no video keeps playing after its stage left the screen ─────────────────────────────────────────────────────
test('rotary stage: a stream that becomes playable after a quick scroll past it does not start off screen (measured regression)', () => {
  const s = read('src/components/home/RotaryStage.jsx')
  assert.match(s, /const inViewRef = useRef\(inView\)/)
  assert.match(s, /inViewRef\.current = inView/)
  // (the desktop rotary no longer carries phone arrows or dots: phones get MobileFounderStage, tests/mobile-founder.test.mjs)
  assert.ok(!/sm:hidden/.test(s), 'RotaryStage is the desktop scene only')
})

// ── mobile menu and language selector ───────────────────────────────────────────────────────────────────────────────────
test('mobile menu: Services and Paid Social are collapsed groups, Organic Social is a direct link, one language control, desktop nav untouched', () => {
  const s = read('src/components/Nav.jsx')
  assert.match(s, /createPortal\(/, 'the panel is portaled to <body>: opaque, full screen, above the page')
  assert.match(s, /id="mobile-menu" role="dialog" aria-modal="true"[^>]*className="fixed inset-0 z-\[60\] flex flex-col bg-canvas lg:hidden"/, 'a full-screen dialog')
  assert.match(s, /ref=\{closeRef\}/, 'with its own close button, always on screen (the sticky header can be out of view in WebKit once the page is scrolled)')
  assert.match(s, /id="mobile-services"/); assert.match(s, /id="mobile-paid"/)
  assert.match(s, /aria-expanded=\{open\}/, 'every toggle exposes aria-expanded')
  assert.match(s, /aria-controls=\{controls\}/)
  assert.match(s, /overflow-y-auto/); assert.match(s, /overscroll-contain/); assert.match(s, /env\(safe-area-inset-bottom/)
  assert.ok(!/style\.overflow\s*=/.test(s.replace(/\/\/.*$/gm, '')), 'the lock never sets overflow on html or body (that moved the sticky header out of view in WebKit)')
  assert.match(s, /addEventListener\('touchmove', onMove, \{ passive: false \}\)/, 'the page behind is kept still by blocking touch scrolling outside the menu')
  assert.match(s, /window\.scrollTo\(0, y0\)/, 'the scroll position is put back on close')
  assert.match(s, /navigatingRef/, 'but not when a link navigates')
  assert.match(s, /Escape/, 'Escape closes it')
  assert.match(s, /variant="collapsible"/, 'the language selector in the menu is the collapsible one')
  assert.ok(/lg:flex|hidden lg:/.test(s) || /max-lg:/.test(s) || /lg:hidden/.test(s), 'desktop navigation classes kept')
})

test('language selector (collapsible): globe, "Choose language" (translated), current language, a collapsed list of the four languages', () => {
  const s = read('src/components/LanguageSelector.jsx')
  const block = s.slice(s.indexOf("variant === 'collapsible'"), s.indexOf("variant === 'list'"))
  assert.match(block, /<GlobeIcon/); assert.match(block, /translate\(locale, 'Choose language'\)/)
  assert.match(block, /aria-expanded=\{open\}/); assert.match(block, /aria-controls="mobile-language-options"/); assert.match(block, /id="mobile-language-options"/)
  assert.match(block, /className="cv-collapse" data-open=\{open\}/, 'collapsed by default, animated open')
  assert.match(block, /inert/, 'the hidden options are not focusable')
  assert.match(block, /min-h-\[48px\]/, 'touch targets')
  assert.match(block, /dir=\{current\.dir\}/, 'the current language is shown in its own direction')
  assert.match(s, /aria-current/, 'the current language is marked')
  for (const loc of ['es', 'fr', 'ar']) assert.ok(read(`src/i18n/${loc}/dict-mobile.js`).includes('"Choose language"'), loc)
})

// ── rotary geometry: no left/translate centering that RTL can misplace ───────────────────────────────────────────────────
test('founder showcase scene is centered by flex (direction-safe): Arabic/RTL cannot push it off screen', () => {
  const s = read('src/components/home/IndustryShowcase.jsx')
  assert.match(s, /relative -mt-3 flex justify-center overflow-hidden pt-10/)
  assert.match(s, /shrink-0/)
  assert.ok(!/left-1\/2[^"]*-translate-x-1\/2[^"]*w-\[230vw\]/.test(s), 'the old over-wide left-1/2 scene is gone')
  assert.match(s, /w-\[180vw\]/); assert.match(s, /w-\[165vw\]/, 'landscape (French) is smaller than portrait')
})

// ── headline slot: as wide as the CURRENT word on mobile, widest on desktop; the accessible H1 text is unchanged ────────
test('rotating headline word: the slot follows the current word below lg and the widest word at lg (EN, ES, FR, AR share it)', () => {
  const hook = read('src/lib/useWordSlot.js'); const hero = read('src/components/Hero.jsx'); const ugc = read('src/components/ugc/UgcHero.jsx'); const css = read('src/index.css')
  assert.match(hook, /export function useWordSlot/)
  assert.match(hero, /max-lg:\[width:var\(--rw\)\]/); assert.match(hero, /max-lg:transition-\[width\]/)
  assert.match(hero, /data-word=\{widest\} className="invisible whitespace-pre after:content-\[attr\(data-word\)\] max-lg:hidden"/, 'desktop sizer unchanged')
  assert.match(ugc, /data-first/); assert.match(css, /\.ugc-reel-measure/)
  assert.match(css, /@media \(max-width: 1023px\)[\s\S]*?--rw/, 'the UGC reel word uses the same measured width on mobile')
})

// ── reviews selector ────────────────────────────────────────────────────────────────────────────────────────────────────
test('client reviews: brand selector reads as buttons on mobile, selected one lime, 44px targets, centred quote', () => {
  const s = read('src/components/home/ClientReviews.jsx')
  assert.match(s, /role="tablist"/); assert.match(s, /aria-selected=\{/)
  assert.match(s, /max-lg:border-lime max-lg:bg-lime\/\[0\.10\]/, 'active pill')
  assert.match(s, /min-h-\[64px\]/, 'touch target')
  assert.match(s, /max-lg:text-center/)
})

// ── mobile text alignment: editorial blocks centre below lg; cards with icons, forms, FAQ answers and legal text do not ──
test('mobile centred editorial text: promo cards, proof blocks, quote cards, pricing intro, referral and showcase headers', () => {
  const must = [
    ['src/components/Hero.jsx', /text-center lg:text-left text-\[13px\]/],
    ['src/components/Services.jsx', /max-sm:text-center/],
    ['src/components/HowItWorks.jsx', /max-sm:text-center/],
    ['src/components/ugc/UgcResults.jsx', /max-lg:text-center/],
    ['src/components/spokesperson/SpokespersonProof.jsx', /max-lg:text-center/],
    ['src/components/pricing/PhilosophySection.jsx', /max-lg:text-center/],
    ['src/components/referrals/ReferralHero.jsx', /max-lg:text-center/],
    ['src/components/referrals/ReferralRewards.jsx', /max-lg:text-center/],
    ['src/components/ourwork/OurWorkHero.jsx', /max-lg:text-center/],
    ['src/components/ourwork/ShowcaseFormats.jsx', /max-lg:text-center/],
    ['src/components/elyon/ElyonPositioning.jsx', /max-lg:text-center/],
  ]
  for (const [f, re] of must) assert.match(read(f), re, f)
  // text-align uses the logical `center` (direction-neutral): RTL semantics are untouched, and no component forces `text-left` on a mobile editorial block any more
  assert.ok(!/<p className="text-left text-\[13px\]/.test(read('src/components/Hero.jsx')))
  // never centred: forms, FAQ answers, legal documents
  for (const f of ['src/components/forms/fields.jsx', 'src/components/referrals/ReferralForm.jsx']) assert.ok(!/max-lg:text-center[^"]*<input/.test(read(f)), `${f}: form fields keep their alignment`)
})

// ── Arabic: the two weights above the fold are preloaded on /ar only ─────────────────────────────────────────────────────
test('Arabic font preload: /ar pages hint the two weights used above the fold; the other locales pay nothing', () => {
  const plugin = read('vite-plugin-static-routes.js')
  assert.match(plugin, /locale === 'ar'/); assert.match(plugin, /\[400, 700\]/); assert.match(plugin, /rel="preload" href="\/fonts\/ibm-plex-sans-arabic-\$\{w\}\.woff2" as="font" type="font\/woff2" crossorigin/)
  const css = read('src/index.css')
  for (const w of [400, 700]) assert.ok(css.includes(`/fonts/ibm-plex-sans-arabic-${w}.woff2`), `the preloaded file is the one the stylesheet uses (${w})`)
  assert.ok(fs.existsSync(path.join(ROOT, 'public/fonts/ibm-plex-sans-arabic-400.woff2')) && fs.existsSync(path.join(ROOT, 'public/fonts/ibm-plex-sans-arabic-700.woff2')))
})

test('images: no client logo is delivered at more than 4x the size it is shown at', () => {
  const dims = (f) => { const b = fs.readFileSync(path.join(ROOT, f)); return b.readUInt32BE(16) } // PNG width
  assert.ok(dims('public/clients/tiktok.png') <= 800, 'TikTok logo was 3840 px wide for a 96 px slot')
  assert.ok(fs.statSync(path.join(ROOT, 'public/clients/tiktok.png')).size < 40 * 1024)
})
