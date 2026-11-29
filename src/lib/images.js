import { IMAGE_VERSIONS } from '../content/imageVersions.js'

/* Responsive, versioned same-origin images (generated manifest: src/content/imageVersions.js, made by scripts/optimize-images.py).

   • `versioned(src)`   the URL with ?v=<hash of the file's bytes>: a changed file is a new URL, so vercel.json can cache these for a year (immutable) while an unversioned URL keeps its short cache.
   • `posterImage(src, sizes)`   { src, srcSet, sizes } for a portrait poster that has -w270 / -w405 / -w540 variants: the browser downloads ONE of them for the slot it draws (a video's `poster` attribute must
                         then be set to the chosen file, see useChosenPoster, or the browser would fetch a second one). A poster without variants returns its plain URL.
   • `logoImage(src, height)`   { src, srcSet, width, height } for a client logo drawn `height` px tall: 2x and 3x WebP variants as density candidates, and the intrinsic ratio as width/height attributes (the CSS
                         that sizes the logo stays as it was). SVG logos get only the attributes.
   Everything falls back to the original URL when a file has no entry, so a new image works before the script has been run. */

const entry = (src) => { const e = IMAGE_VERSIONS[src]; return e && typeof e === 'object' ? e : undefined } // a variant's entry is just its hash
const hashOf = (src) => { const e = IMAGE_VERSIONS[src]; return typeof e === 'string' ? e : e?.v }
export const versioned = (src) => (hashOf(src) ? `${src}?v=${hashOf(src)}` : src)

const variant = (src, w) => {
  const url = `${src.replace(/\.webp$/, '')}-w${w}.webp`
  return versioned(url)
}

/* sizes for the homepage / UGC hero stage (CreatorVideoStage): the centre phone and the two phones behind it (drawn at 80%) */
export const HERO_SIZES = '(min-width: 1280px) 256px, (min-width: 1024px) 204px, (min-width: 768px) 230px, (min-width: 420px) 200px, 178px' // measured image widths (the phone minus its bezel)
export const HERO_SIDE_SIZES = '(min-width: 1280px) 198px, (min-width: 1024px) 158px, (min-width: 768px) 178px, (min-width: 420px) 155px, 138px' // the two phones behind: drawn at 80% and turned 15 degrees

/* the homepage client stage: the phone stage (below 640 px) and the three-phone scene (640 px and up); measured image widths */
export const FOUNDER_PHONE_SIZES = 'min(calc(50vw - 12px), 208px)'
export const FOUNDER_PHONE_LANDSCAPE_SIZES = 'min(66vw, 320px)'
export const FOUNDER_ROTARY_SIZES = '(min-width: 1280px) 304px, (min-width: 1024px) 243px, 214px'
export const FOUNDER_ROTARY_LANDSCAPE_SIZES = '(min-width: 1280px) 754px, (min-width: 1024px) 603px, 530px' // the French client stage (landscape videos)

export function posterImage(src, sizes) {
  const e = entry(src)
  if (!e?.set?.length || !src.endsWith('.webp')) return { src }
  const mid = e.set.includes(405) ? 405 : e.set[e.set.length - 1]
  return { src: variant(src, mid), srcSet: e.set.map((w) => `${variant(src, w)} ${w}w`).join(', '), sizes }
}

/* The variant the browser would pick for a slot `cssPx` wide on a screen with `dpr` device pixels per CSS pixel: the smallest candidate that is at least that many device pixels wide (the rule browsers
   use for `sizes`). For the slots drawn only in the browser (a back card of the deck, a video `poster`, a pre-decode) so they name the SAME file the server-rendered <img srcset> chose: one download. */
export function posterForSlot(src, cssPx, dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1) {
  const e = entry(src)
  if (!e?.set?.length || !src.endsWith('.webp')) return src
  const need = cssPx * dpr
  return variant(src, e.set.find((w) => w >= need) ?? e.set[e.set.length - 1])
}

/* One fixed file for slots where srcset is not practical (the founder client stage: the poster is also the video's `poster` and is set and pre-decoded from several places): the LARGEST variant, a re-encoded
   copy of the original at a lower size in bytes. Posters without variants keep their URL. */
export function posterAt(src) {
  const e = entry(src)
  if (!e?.set?.length || !src.endsWith('.webp')) return src
  return variant(src, e.set[e.set.length - 1])
}

export function logoImage(src, height) {
  const e = entry(src)
  if (!e) return { src }
  const dims = e.w && e.h ? { width: Math.round((e.w * height) / e.h), height } : {}
  if (!e.hs?.length) return { src: versioned(src), ...dims }
  const url = (H) => versioned(`${src.replace(/\.[a-z]+$/, '')}-h${H}.webp`)
  const pick = (m) => e.hs.find((H) => H >= height * m) ?? e.hs[e.hs.length - 1]
  const h2 = pick(2), h3 = pick(3)
  return { src: url(h2), srcSet: h2 === h3 ? undefined : `${url(h2)} 2x, ${url(h3)} 3x`, ...dims }
}

/* The <link rel="preload" as="image"> for the hero's centre poster (written into the prerendered HTML of the four homepages): same srcset, sizes and URLs as the <img>, so the browser matches them and downloads once. */
export function posterPreloadTag(src, sizes = HERO_SIZES) {
  const p = posterImage(src, sizes)
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  return `<link rel="preload" as="image" fetchpriority="high" href="${esc(p.src)}"${p.srcSet ? ` imagesrcset="${esc(p.srcSet)}" imagesizes="${esc(p.sizes)}"` : ''}>`
}

/* logoImage without width/height (for an <img> that already carries its own attributes) */
export const logoSet = (src, height) => { const { width, height: h, ...rest } = logoImage(src, height); return rest } // eslint-disable-line no-unused-vars
