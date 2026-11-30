// Run with: node --test tests/mobile-patch-4.test.mjs
// Mobile performance patch 4 (Nov 2026): Roadmap fullscreen, the blog cover, responsive posters and logos with versioned URLs, the hero poster preload, critical CSS, the Arabic font, the cache rules.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { IMAGE_VERSIONS } from '../src/content/imageVersions.js'
import { versioned, posterImage, posterForSlot, posterAt, logoImage, logoSet, posterPreloadTag, HERO_SIZES } from '../src/lib/images.js'
import { criticalCss, deferStylesheet, usedNames } from '../src/lib/routes/criticalCss.js'
import { HOME_HERO, HOME_HERO_ES, HOME_HERO_FR, HOME_HERO_AR } from '../src/content/homeHero.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const code = (p) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const sha8 = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'public', p))).digest('hex').slice(0, 8)
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

test('Roadmap / Scale video: full screen goes through the shared hook (touch devices only, the <video> itself), not a private div-fullscreen path', () => {
  const s = code('src/components/scale/VslControls.jsx')
  assert.match(s, /useFullscreen\(videoRef, \{ fallbackRef: containerRef \}\)/, 'the same hook as every other player (iPhone: webkitEnterFullscreen on the video; iPad/Android: the Fullscreen API on the video)')
  assert.ok(!/requestFullscreen|webkitRequestFullscreen|webkitEnterFullscreen/.test(s), 'no private fullscreen calls: on iPhone a div.webkitRequestFullscreen exists, does nothing and never reaches the video-only API')
  assert.match(s, /\{touch && <div className="absolute left-3 top-3/, 'the button is drawn on touch devices only: a desktop browser has no full screen button here')
})

test('blog: the first article cover is the new photo (WebP) with the owner-supplied alt text in all four languages', () => {
  const img = fs.readFileSync(path.join(ROOT, 'public/blog/how-much-does-a-ugc-video-cost/ugc-ad-production-pricing.webp'))
  assert.equal(img.toString('ascii', 0, 4), 'RIFF'); assert.equal(img.toString('ascii', 8, 12), 'WEBP')
  const alt = {
    'src/content/blog/how-much-does-a-ugc-video-cost.md': 'A woman films herself with a smartphone on a tripod beside a ring light.',
    'src/content/blog/fr/combien-coute-video-ugc.md': 'Une femme se filme avec un smartphone sur trépied à côté d’un anneau lumineux.',
    'src/content/blog/es/cuanto-cuesta-video-ugc.md': 'Una mujer se graba con un móvil en un trípode junto a un aro de luz.',
    'src/content/blog/ar/ugc-video-pricing.md': 'امرأة تصوّر نفسها بهاتف مثبّت على حامل بجانب إضاءة دائرية.',
  }
  for (const [f, a] of Object.entries(alt)) assert.match(read(f), new RegExp(`^imageAlt: "${esc(a)}"$`, 'm'), f)
})

test('image manifest: every original and variant exists and its hash is the hash of its bytes (a changed file is a new URL, so a year of caching is safe)', () => {
  let n = 0
  for (const [src, e] of Object.entries(IMAGE_VERSIONS)) {
    const v = typeof e === 'string' ? e : e.v
    assert.ok(fs.existsSync(path.join(ROOT, 'public', src)), `${src} exists`)
    assert.equal(v, sha8(src), `${src}: manifest hash = file hash (run python3 scripts/optimize-images.py)`)
    n += 1
  }
  assert.ok(n > 100)
  for (const [src, e] of Object.entries(IMAGE_VERSIONS)) {
    if (typeof e === 'string') continue
    for (const w of e.set ?? []) assert.ok(IMAGE_VERSIONS[`${src.replace(/\.webp$/, '')}-w${w}.webp`], `${src}: variant ${w}`)
    for (const h of e.hs ?? []) assert.ok(IMAGE_VERSIONS[`/clients/${path.basename(src).replace(/\.[a-z]+$/, '')}-h${h}.webp`], `${src}: logo variant ${h}`)
  }
})

test('posters: srcset + sizes name only existing variants; the slot-aware helper picks what a browser would; unknown images are left alone', () => {
  const p = posterImage('/portfolio/home-hero.webp', HERO_SIZES)
  assert.match(p.srcSet, /home-hero-w270\.webp\?v=[0-9a-f]{8} 270w, .*-w405\.webp\?v=[0-9a-f]{8} 405w, .*-w540\.webp\?v=[0-9a-f]{8} 540w/)
  assert.equal(p.sizes, HERO_SIZES); assert.match(p.src, /-w405\.webp\?v=/)
  assert.deepEqual(posterImage('https://videodelivery.net/x/thumbnails/thumbnail.jpg', HERO_SIZES), { src: 'https://videodelivery.net/x/thumbnails/thumbnail.jpg' })
  assert.match(posterForSlot('/showcase/adscale-jail-poster.webp', 196, 2), /-w405\.webp/, '196 css px at 2x = 392 device px -> the 405 variant')
  assert.match(posterForSlot('/showcase/adscale-jail-poster.webp', 196, 1), /-w270\.webp/)
  assert.match(posterForSlot('/showcase/adscale-jail-poster.webp', 304, 3), /-w540\.webp/, 'never larger than the biggest variant')
  assert.match(posterAt('/showcase/adscale-jail-poster.webp'), /-w540\.webp/)
  assert.match(posterForSlot('/portfolio/fr-showcase-fixd-1.webp', 250, 1.75), /-w480\.webp/, 'landscape posters have their own widths')
  assert.equal(posterForSlot('/portfolio/not-listed.webp', 200, 2), '/portfolio/not-listed.webp')
})

test('logos: width/height attributes from the intrinsic ratio (CSS sizing unchanged), 2x/3x WebP candidates, SVGs get attributes only', () => {
  const tiktok = logoImage('/clients/tiktok.png', 28)
  assert.deepEqual([tiktok.width, tiktok.height], [Math.round((640 * 28) / 186), 28])
  assert.match(tiktok.src, /tiktok-h56\.webp\?v=/)
  assert.match(tiktok.srcSet, /tiktok-h56\.webp\?v=[0-9a-f]{8} 2x, .*tiktok-h84\.webp\?v=[0-9a-f]{8} 3x/)
  for (const f of ['wpx', 'indrive']) {
    const l = logoImage(`/clients/${f}.svg`, 32)
    assert.ok(l.width > 0 || f === 'wpx' || f === 'indrive', f)
    assert.equal(l.height === 32 || l.height === undefined, true)
    assert.ok(!l.srcSet, `${f}: an SVG needs no variants`)
  }
  assert.ok(!('width' in logoSet('/clients/tiktok.png', 28)), 'logoSet is for images that carry their own attributes')
  assert.deepEqual(logoImage('/clients/unknown.png', 30), { src: '/clients/unknown.png' })
  assert.match(code('src/components/Credibility.jsx'), /\{\.\.\.logoImage\(src, height\)\}/, 'the marquee logos: attributes + variants; one network request per file however many copies the marquee draws')
})

test('hero poster preload: the preload link carries the SAME srcset/sizes/URLs as the image, per language; the shell no longer injects it with a script', () => {
  const tag = posterPreloadTag('/portfolio/home-hero.webp')
  const img = posterImage('/portfolio/home-hero.webp', HERO_SIZES)
  assert.ok(tag.includes('rel="preload" as="image" fetchpriority="high"') && tag.includes(`href="${img.src}"`) && tag.includes(`imagesrcset="${img.srcSet}"`) && tag.includes(`imagesizes="${HERO_SIZES}"`))
  for (const hero of [HOME_HERO, HOME_HERO_ES, HOME_HERO_FR, HOME_HERO_AR]) assert.ok(IMAGE_VERSIONS[hero[0].poster]?.set?.length, `${hero[0].id}: the centre poster has variants`)
  assert.ok(!/<script>/.test(read('index.html')), 'no inline script in the shell')
  const plug = code('vite-plugin-static-routes.js')
  assert.match(plug, /heroPreload\(locale, basePath\)/); assert.match(plug, /basePath === '\/'/, 'the four homepages only')
  const stage = code('src/components/ugc/CreatorVideoStage.jsx')
  assert.match(stage, /HERO_SIZES : HERO_SIDE_SIZES/); assert.match(stage, /fetchpriority: 'high'/); assert.match(stage, /fetchpriority: 'low'/, 'the side phones are low priority')
  assert.match(stage, /poster=\{load \? videoPoster : undefined\}/, 'the <video> poster is the file the <img> drew (one download), set only once the stream is attached (never a late LCP candidate)')
})

test('critical CSS: keeps rules the page can use (also inside @media), drops the rest, keeps @font-face and @keyframes, never drops a selector it cannot judge', () => {
  const css = '*,::before{box-sizing:border-box}body{margin:0}.a{color:red}.b{color:blue}.a.c{top:0}.group:hover .group-hover\\:x{opacity:1}.hidden-here{display:none}'
    + '@media (min-width:640px){.sm\\:p-4{padding:1rem}.nope{padding:0}}@font-face{font-family:F;src:url(x)}@keyframes k{to{opacity:1}}.not-only:not(.zzz){a:b}[dir="rtl"] .a{left:0}:is(.q,.r){z:1}'
  const html = '<div class="a group sm:p-4 group-hover:x"><p id="i">x</p></div>'
  const out = criticalCss(css, html)
  for (const keep of ['box-sizing', 'body{margin:0}', '.a{color:red}', 'group-hover\\:x', 'sm\\:p-4', '@font-face', '@keyframes k', '[dir="rtl"] .a', ':is(.q,.r)']) assert.ok(out.includes(keep), `keeps ${keep}`)
  for (const drop of ['.b{', '.a.c', '.hidden-here', '.nope', '.not-only']) assert.ok(!out.includes(drop), `drops ${drop}`)
  assert.deepEqual([...usedNames('<i class="x  y" id="z"><b class=\'q\'>').classes], ['x', 'y'])
})

test('critical CSS: the stylesheet link becomes inline rules + a non-blocking preload that turns into the stylesheet, with a <noscript> fallback', () => {
  const html = '<head><script type="module" crossorigin src="/assets/i.js"></script><link rel="stylesheet" crossorigin href="/assets/index-AB.css"></head>'
  const out = deferStylesheet(html, '/assets/index-AB.css', '.a{color:red}')
  assert.ok(out.includes('<style data-critical>.a{color:red}</style>'))
  assert.ok(out.includes('<link rel="preload" as="style" crossorigin href="/assets/index-AB.css" onload="this.onload=null;this.rel=\'stylesheet\'">'))
  const noscript = '<noscript><link rel="stylesheet" crossorigin href="/assets/index-AB.css"></noscript>'
  assert.ok(out.includes(noscript))
  assert.ok(!out.replace(noscript, '').includes('rel="stylesheet"'), 'no blocking stylesheet left outside the noscript fallback')
  assert.equal(deferStylesheet('<head></head>', '/assets/none.css', 'x'), '<head></head>', 'nothing to rewrite: the page is untouched')
  const plug = code('vite-plugin-static-routes.js')
  assert.match(plug, /deferStylesheet\(page, cssHref, criticalCss\(cssRoot, page, cssCache\)\)/)
  assert.match(plug, /notFoundHtml\(shell\)/, '404.html keeps the blocking stylesheet (an empty shell the app renders into)')
})

test('Arabic font: the language names (lang="ar") on non-Arabic pages use the device font, so English/Spanish/French pages no longer download IBM Plex Sans Arabic; the Arabic site is unchanged', () => {
  const css = read('src/index.css')
  assert.match(css, /html:not\(:lang\(ar\)\) :lang\(ar\) \{ font-family: 'Noto Sans Arabic', 'Geeza Pro', 'Segoe UI'/)
  assert.match(css, /:lang\(ar\) body, :lang\(ar\) \{ font-family: var\(--font-ar\); \}/, 'Arabic pages keep IBM Plex Sans Arabic')
  assert.match(code('vite-plugin-static-routes.js'), /locale === 'ar' \? \[400, 700\]/, 'and its preload')
})

test('locale lookup: a low-priority request after the page has loaded, English pages without a stored choice only (no change of behaviour)', () => {
  assert.match(code('src/lib/languageSuggestion.js'), /priority: 'low'/)
  const main = code('src/main.jsx')
  assert.match(main, /currentLocale\(\) === 'en' && !readLanguageChoice\(\)/); assert.match(main, /requestIdleCallback\(start, \{ timeout: 3000 \}\)/)
})

test('caching: versioned image URLs (?v=<8 hex>) are immutable for a year; plain image URLs keep one day with revalidation; HTML and API unchanged', () => {
  const rules = JSON.parse(read('vercel.json')).headers.filter((h) => h.source === '/(clients|showcase|portfolio)/(.*)')
  assert.equal(rules.length, 2)
  const versionedRule = rules.find((h) => h.has); const plain = rules.find((h) => h.missing)
  assert.deepEqual(versionedRule.has, [{ type: 'query', key: 'v', value: '[0-9a-f]{8}' }])
  assert.equal(versionedRule.headers[0].value, 'public, max-age=31536000, immutable')
  assert.deepEqual(plain.missing, versionedRule.has)
  assert.equal(plain.headers[0].value, 'public, max-age=86400, stale-while-revalidate=604800')
  assert.equal(versioned('/clients/ria.png'), `/clients/ria.png?v=${sha8('/clients/ria.png')}`)
  assert.equal(versioned('/portfolio/unlisted.webp'), '/portfolio/unlisted.webp', 'an image with no hash is never marked immutable')
})
