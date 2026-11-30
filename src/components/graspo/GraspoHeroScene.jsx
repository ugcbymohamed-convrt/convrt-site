import { useCallback, useEffect, useRef } from 'react'
import { remap } from '../caseStudies/shared/useScrollDriver.js'
import { usePrefersReducedMotion } from '../caseStudies/shared/usePrefersReducedMotion.js'

/* ─────────────────────────────────────────────
   GRASPO HERO: THE PAPER BURST.

   A stack of A4 sheets sits in the hero. As the visitor scrolls it up through the screen, the stack BURSTS: 26 sheets are flung out of it, tumbling in
   3D, and spread across the WHOLE hero (the black frame), in two depths:
     • FAR  sheets (behind the text): small and dim, a drifting field of paper that fills the background without hurting the copy (10 to 22 % opacity, so the
            grey paragraph keeps its contrast).
     • NEAR sheets (in front of the text): larger and bright; they cross the screen in flight, then settle half cropped against the left and right edges,
            so no sheet rests on a line of text.
   Every sheet is the same A4 page (210 x 297) and carries the printer's CMYK colour bar at the bottom. A lime flash and one shock-wave ring leave the stack at
   the burst. THE ANIMATION ENDS: the whole scene (flying sheets and the spent stack) fades out gently over the last third of the scroll, so nothing stays on
   the page afterwards.

   WHERE IT STARTS. Phones and tablets: the stack sits under the call-to-action buttons (GraspoPile, in the text column). Desktop (1280 px and up): the stack
   sits at the bottom of the hero's right-hand margin, where the paper has always been, and the burst leaves from there (DesktopPile below). Only one of
   the two is displayed at a time; the scene reads whichever is visible.

   SCROLL MODEL. Linked to the visible stack's position on screen: nothing moves while the stack scrolls in, the burst plays while it rises through the screen
   (about 60 % of a screen height of scrolling, each sheet with its own delay), the sheets fade from 56 % to 98 % of the stack's trip (top of the stack at
   95 % of the screen height = 0, at 10 % = 1). Only transforms and opacity are written, from one rAF per scroll tick, straight to the elements (no React
   re-render); scroll listeners exist only while the hero is near the screen. The layers are pointer-events-none and aria-hidden. Geometry is measured from
   the DOM on every tick, so it is right at every width, in every language, and after late layout shifts. Sheets are objects, not text: never mirrored in
   Arabic (GraspoHero wraps the scene in a dir="ltr" island).

   REDUCED MOTION. No flying sheets at all: the stack stays where it is.
   PERFORMANCE. 14 far + 12 near sheets = 26 compositor layers; no filters, no blur, no canvas, no images.
───────────────────────────────────────────── */

const ACCENT = '#d5ff40'
const ASPECT = 297 / 210
const SHEET_BG = 'linear-gradient(155deg, #faf7ef 0%, #efe8d8 55%, #e6ddc9 100%)'
const SHEET_SHADOW = '0 1px 1px rgba(15,10,5,0.35), 0 14px 30px -14px rgba(0,0,0,0.65)'
const BURST_FROM = 0.1 // scroll progress (0..1 of the stack's trip up the screen) at which the burst starts…
const BURST_TO = 0.88 // …and the progress at which the last sheet has landed
const FADE_FROM = 0.56 // the whole scene fades out between these two progress values (smooth, so it is gentle)
const FADE_TO = 0.98

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n)
const lerp = (a, b, t) => a + (b - a) * t
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4)
const smooth = (t) => t * t * (3 - 2 * t)

function rng(seed) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/* The cast: built once, deterministically (same on server and client). Positions are FRACTIONS of the hero's width (fx) and of the usable height above
   and below the stack (u: 0 = top of the hero, 1 = bottom), turned into pixels on every tick. */
function buildCast() {
  const r = rng(20261201)
  const cast = []
  const pick = (a, b) => a + (b - a) * r()
  // FAR: stratified over the whole frame (5 columns x 3 bands, 14 of the 15 cells), behind the text.
  const cells = []
  for (let c = 0; c < 5; c++) for (let b = 0; b < 3; b++) cells.push([c, b])
  cells.splice(Math.floor(r() * cells.length), 1)
  cells.forEach(([c, b], i) => {
    cast.push({
      layer: 'far', size: pick(0.5, 0.82),
      fx: (c + 0.12 + 0.76 * r()) / 5, u: (b + 0.1 + 0.8 * r()) / 3,
      rz0: pick(-6, 6), rz1: pick(-200, 200), turnsX: Math.round(pick(0, 1)), rxEnd: pick(-28, 28), ryEnd: pick(-24, 24),
      start: pick(0.0, 0.34), dur: pick(0.56, 0.7), bulge: pick(-190, 190), alpha: pick(0.1, 0.22), phase: pick(0, 6.28), detail: i % 3, bump: 0.1,
    })
  })
  // NEAR: twelve bright sheets that end half cropped against the left/right edges (alternating sides, spread over the height).
  for (let i = 0; i < 12; i++) {
    const side = i % 2 === 0 ? 1 : -1
    cast.push({
      layer: 'near', size: pick(0.85, 1.25), side,
      fx: side > 0 ? 0.96 + 0.09 * r() : -0.06 + 0.1 * r(), u: (((i * 5) % 12) + 0.15 + 0.7 * r()) / 12,
      rz0: pick(-6, 6), rz1: pick(-260, 260), turnsX: 1 + Math.round(r()), rxEnd: pick(-24, 24), ryEnd: pick(-22, 22),
      start: pick(0.0, 0.4), dur: pick(0.52, 0.64), bulge: pick(-260, 260), alpha: 1, phase: pick(0, 6.28), detail: (i + 1) % 3, bump: 0.3,
    })
  }
  return cast
}
const CAST = buildCast()
const FAR = CAST.filter((c) => c.layer === 'far')
const NEAR = CAST.filter((c) => c.layer === 'near')

/* The stack's sheet width, the same formula as the CSS clamp on the stacks (30vw between 96 and 116 px). */
const pileSheetWidth = () => clamp((window.innerWidth || 390) * 0.3, 96, 116)

/* The printer's colour bar: cyan, magenta, yellow, black, at the bottom of every page. Sized in percent so it scales with the sheet. */
function CmykBar() {
  return (
    <div aria-hidden="true" className="absolute flex" style={{ left: '9%', bottom: '4.5%', width: '36%', gap: '3%' }}>
      {['#00AEEF', '#EC008C', '#FFE000', '#111111'].map((c) => <span key={c} style={{ flex: '1 1 0', aspectRatio: '1 / 1', background: c, opacity: 0.9 }} />)}
    </div>
  )
}

/* ── a sheet's face: the colour bar, a soft crease, sometimes crop marks or a lime swatch, and a shade layer that darkens it as it turns edge-on ── */
function Face({ detail }) {
  const stroke = 'rgba(10,10,11,0.4)'
  return (
    <>
      {detail === 1 && (
        <>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="absolute left-[6%] top-[4%] h-[6%] w-[9%]"><path d="M1 6V1H6" stroke={stroke} strokeWidth="0.8" fill="none" /></svg>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="absolute bottom-[4%] right-[6%] h-[6%] w-[9%]"><path d="M15 10v5h-5" stroke={stroke} strokeWidth="0.8" fill="none" /></svg>
        </>
      )}
      {detail === 2 && <div className="absolute rounded-[1px]" style={{ right: '14%', top: '12%', width: '16%', height: '10%', background: `${ACCENT}55` }} />}
      <CmykBar />
      <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-black/[0.07]" />
      <div data-shade aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: 0 }} />
    </>
  )
}

function Sheet({ cfg, innerRef }) {
  return (
    <div
      ref={innerRef}
      className="absolute left-0 top-0 overflow-hidden rounded-[2px]"
      style={{ width: `calc(var(--sw) * ${cfg.size})`, aspectRatio: '210 / 297', opacity: 0, visibility: 'hidden', willChange: 'transform, opacity', background: SHEET_BG, boxShadow: SHEET_SHADOW }}
    >
      <Face detail={cfg.detail} />
    </div>
  )
}

/* ── placement: one sheet at burst progress tg (0..1), scroll progress p, fade multiplier f ── */
function place(el, cfg, tg, p, f, g) {
  if (!el) return
  const t = remap(tg, cfg.start, cfg.start + cfg.dur)
  const e = easeOutQuart(t)
  const w = g.sw * cfg.size, h = w * ASPECT // layout box of the sheet; on a phone the near sheets fly smaller (g.k) and land further out, so the copy and buttons stay clear
  // landing spot, in px of the hero frame
  const tx = (cfg.layer === 'near' ? cfg.fx + (g.narrow ? cfg.side * 0.04 : 0) : cfg.fx) * g.W
  const ty = g.yLo + cfg.u * (g.yHi - g.yLo)
  const dx = tx - g.ox, dy = ty - g.oy, len = Math.hypot(dx, dy) || 1
  const arc = Math.sin(Math.PI * t) * cfg.bulge
  const landed = t >= 1 ? 1 : 0
  const sway = Math.sin(p * 7 + cfg.phase) * landed // after landing: a slow drift that follows the scroll
  const swayAmp = cfg.layer === 'far' ? 7 : 4
  const x = g.ox + dx * e + (-dy / len) * arc + sway * swayAmp
  const y = g.oy + dy * e + (dx / len) * arc + Math.cos(p * 6 + cfg.phase) * swayAmp * landed
  const rz = lerp(cfg.rz0, cfg.rz1, e) + sway * 2.5
  const rx = cfg.rxEnd + cfg.turnsX * 360 * (1 - e)
  const ry = cfg.ryEnd + cfg.turnsX * 180 * (1 - e)
  const scale = lerp(1 / cfg.size, 1, easeOutCubic(t)) * (1 + cfg.bump * Math.sin(Math.PI * t)) * (cfg.layer === 'near' ? lerp(1, g.k, easeOutCubic(t)) : 1)
  el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0) rotateZ(${rz.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(${scale.toFixed(3)})`
  const base = cfg.layer === 'far' ? lerp(1, cfg.alpha, remap(t, 0.12, 0.8)) : lerp(1, 0.96, remap(t, 0.5, 1))
  el.style.opacity = (base * f).toFixed(3)
  const shade = el.querySelector('[data-shade]')
  if (shade) shade.style.opacity = ((1 - Math.abs(Math.cos((rx * Math.PI) / 180) * Math.cos((ry * Math.PI) / 180))) * 0.6).toFixed(3)
}

/* The stack: reserves its space (prerendered, no layout shift) and is where the burst starts. Its flash and ring live here too. */
function PileInner() {
  const sheets = [0, 1, 2, 3, 4, 5]
  return (
    <>
      <div data-paper-glow className="absolute left-1/2 rounded-full" style={{ bottom: '0px', width: 'calc(var(--sw) * 3)', aspectRatio: '1 / 1', transform: 'translateX(-50%)', background: `radial-gradient(circle, ${ACCENT}55 0%, ${ACCENT}00 68%)`, opacity: 0.16 }} />
      <div data-paper-ring className="absolute left-1/2 rounded-full border" style={{ bottom: 'calc(var(--sw) * 0.7)', width: 'calc(var(--sw) * 1.2)', aspectRatio: '1 / 1', borderColor: `${ACCENT}99`, transform: 'translate(-50%, 50%) scale(0.2)', opacity: 0 }} />
      <div data-paper-sheets className="absolute inset-0">
        {sheets.map((i) => (
          <div
            key={i}
            className="absolute overflow-hidden rounded-[2px]"
            style={{ width: 'var(--sw)', aspectRatio: '210 / 297', left: `calc(50% - var(--sw) / 2 + ${(i % 2 ? 1 : -1) * i * 0.7}px)`, bottom: `${2 + i * 2.6}px`, transform: `rotate(${[-1.4, 1.1, -0.6, 1.5, -1.2, -4][i]}deg)`, background: SHEET_BG, boxShadow: SHEET_SHADOW, zIndex: i }}
          >
            {i === 5 && <CmykBar />}
          </div>
        ))}
      </div>
    </>
  )
}
const PILE_STYLE = { '--sw': 'clamp(96px, 30vw, 116px)', height: 'calc(var(--sw) * 1.4143 + 66px)' }

/* Phones and tablets: in the text column, under the buttons. */
export function GraspoPile() {
  return (
    <div data-paper-pile aria-hidden="true" className="pointer-events-none relative mx-auto mt-2 w-full xl:hidden" style={PILE_STYLE}>
      <PileInner />
    </div>
  )
}

/* Desktop (1280 px and up): the bottom of the hero's right-hand margin (the middle of the strip between the 960 px content column and the screen edge). */
function DesktopPile() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 hidden xl:block">
      <div data-paper-pile className="absolute" style={{ ...PILE_STYLE, width: 'var(--sw)', left: 'calc((3 * 100% + 960px) / 4)', bottom: '26px', transform: 'translateX(-50%)' }}>
        <PileInner />
      </div>
    </div>
  )
}

/* The two full-hero layers plus the desktop stack. Render once, as a direct child of the hero <section> (which clips them), BEFORE the text container. */
export default function GraspoHeroScene() {
  const reducedMotion = usePrefersReducedMotion()
  const farLayer = useRef(null)
  const nearLayer = useRef(null)
  const els = useRef({ far: [], near: [] })

  const visiblePile = useCallback(() => {
    const section = farLayer.current?.closest('section')
    if (!section) return null
    return [...section.querySelectorAll('[data-paper-pile]')].find((e) => e.getClientRects().length > 0) || null
  }, [])

  const render = useCallback((p) => {
    const layer = farLayer.current, pile = visiblePile()
    if (!layer || !pile) return
    const tg = remap(p, BURST_FROM, BURST_TO)
    const f = 1 - smooth(remap(p, FADE_FROM, FADE_TO))
    const all = [...FAR.map((cfg, i) => [els.current.far[i], cfg]), ...NEAR.map((cfg, i) => [els.current.near[i], cfg])]
    const sheetsEl = pile.querySelector('[data-paper-sheets]'), glow = pile.querySelector('[data-paper-glow]'), ring = pile.querySelector('[data-paper-ring]')
    if (f <= 0.001 || p <= 0) { // before the burst the sheets hide inside the stack; after the fade they are gone
      for (const [el] of all) if (el) { el.style.visibility = 'hidden'; el.style.opacity = '0' }
    } else {
      const L = layer.getBoundingClientRect(), P = pile.getBoundingClientRect()
      const sw = pileSheetWidth()
      const W = L.width, H = L.height
      const narrow = W < 700
      const g = {
        W, H, sw, narrow, k: narrow ? 0.78 : 1,
        ox: P.left + P.width / 2 - L.left,
        oy: P.top + P.height - sw * ASPECT * 0.5 - 18 - L.top, // the centre of the stack's top sheet
      }
      g.yLo = Math.max(H * 0.03, g.oy - 1000)
      g.yHi = H * 0.985
      layer.style.setProperty('--sw', `${sw}px`)
      nearLayer.current?.style.setProperty('--sw', `${sw}px`)
      for (const [el, cfg] of all) if (el) { el.style.visibility = 'visible'; place(el, cfg, tg, p, f, g) }
    }
    // the stack: it empties and fades with the scene; the flash and the ring leave it at the burst
    if (sheetsEl) sheetsEl.style.opacity = f.toFixed(3)
    const burst = remap(tg, 0, 0.5)
    if (glow) glow.style.opacity = ((0.16 + 0.5 * Math.sin(Math.PI * clamp(burst * 1.4, 0, 1))) * f).toFixed(3)
    if (ring) {
      const rt = remap(tg, 0.0, 0.42)
      ring.style.transform = `translate(-50%, 50%) scale(${(0.2 + 8 * easeOutCubic(rt)).toFixed(3)})`
      ring.style.opacity = rt > 0 && rt < 1 ? ((1 - rt) * 0.55).toFixed(3) : '0'
    }
  }, [visiblePile])

  useEffect(() => {
    if (reducedMotion) return undefined // no flying sheets; the stack stays
    const layer = farLayer.current
    if (!layer) return undefined
    let raf = null
    const compute = () => {
      raf = null
      const pile = visiblePile()
      if (!pile) return
      const vh = window.innerHeight || 1
      const raw = (0.95 * vh - pile.getBoundingClientRect().top) / (0.85 * vh) // 0 when the stack's top is at 95 % of the screen, 1 at 10 %
      render(clamp(raw, 0, 1))
    }
    const request = () => { if (raf == null) raf = requestAnimationFrame(compute) }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', request, { passive: true })
        window.addEventListener('resize', request)
        request()
      } else {
        window.removeEventListener('scroll', request)
        window.removeEventListener('resize', request)
      }
    }, { rootMargin: '40% 0px' })
    io.observe(layer)
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      if (raf != null) cancelAnimationFrame(raf)
    }
  }, [reducedMotion, render, visiblePile])

  const layerClass = 'pointer-events-none absolute inset-0'
  const layerStyle = { '--sw': '116px', perspective: '900px', perspectiveOrigin: '50% 50%' }
  return (
    <>
      <div ref={farLayer} aria-hidden="true" className={`${layerClass} z-0`} style={layerStyle}>
        {FAR.map((cfg, i) => <Sheet key={i} cfg={cfg} innerRef={(el) => { els.current.far[i] = el }} />)}
      </div>
      <DesktopPile />
      <div ref={nearLayer} aria-hidden="true" className={`${layerClass} z-20`} style={layerStyle}>
        {NEAR.map((cfg, i) => <Sheet key={i} cfg={cfg} innerRef={(el) => { els.current.near[i] = el }} />)}
      </div>
    </>
  )
}
