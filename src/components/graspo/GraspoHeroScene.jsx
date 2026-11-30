import { useCallback, useEffect, useRef } from 'react'
import { useScrollDriver, remap } from '../caseStudies/shared/useScrollDriver.js'
import { usePrefersReducedMotion } from '../caseStudies/shared/usePrefersReducedMotion.js'

/* ─────────────────────────────────────────────
   GRASPO HERO: THE PAPER BURST.

   A stack of premium sheets sits under the call-to-action buttons (GraspoPile). As the visitor scrolls it up through the screen, the stack
   BURSTS: forty-odd sheets and torn shards of sheets are flung out of it in every direction, tumbling in 3D, and spread across the WHOLE hero
   (the black frame), in two depths:
     • FAR  sheets (behind the text): small and dim, a drifting field of paper that fills the background without ever hurting the copy
            (final opacity 0.10 to 0.22, so the grey paragraph keeps its contrast).
     • NEAR sheets (in front of the text): large and bright, and six torn sheets that SHATTER into shards; they fly across the screen in
            mid-flight, then settle against the left and right edges, half cropped by the frame, so no sheet rests on a line of text.
   A lime flash and one expanding shock-wave ring come out of the stack at the moment of the burst.

   SCROLL MODEL. Linked to the stack's position on screen (useScrollDriver, "viewport" model): nothing moves while the stack scrolls in, the burst
   plays while it rises through the lower two thirds of the screen (about 60 % of a screen height of scrolling, each sheet with its own delay),
   and the sheets keep a slow sway after that. Only transforms and opacity are written, from one rAF per scroll tick, straight to the elements
   (no React re-render); the driver is idle whenever the stack is far from the screen. The layers are pointer-events-none and aria-hidden.
   The geometry is measured from the DOM on every tick (the hero's size and the stack's position), so it is right at every width, in every
   language, and after late layout shifts. Sheets are objects, not text: the scene is never mirrored in Arabic (GraspoHero wraps it in a dir="ltr" island).

   REDUCED MOTION. No scroll animation: the finished, settled composition is drawn once (the sheets spread over the frame) and redrawn on resize.
   PERFORMANCE. 14 far + 7 near + 3 shattered sheets (18 shards) = 39 compositor layers, no filters, no blur, no canvas, no images.
───────────────────────────────────────────── */

const ACCENT = '#d5ff40'
const ASPECT = 297 / 210
const SHEET_BG = 'linear-gradient(155deg, #faf7ef 0%, #efe8d8 55%, #e6ddc9 100%)'
const SHEET_SHADOW = '0 1px 1px rgba(15,10,5,0.35), 0 14px 30px -14px rgba(0,0,0,0.65)'
const BURST_FROM = 0.1 // scroll progress (0..1 of the stack's trip up the screen) at which the burst starts…
const BURST_TO = 0.88 // …and the progress at which the last sheet has landed

const clamp = (n, a, b) => (n < a ? a : n > b ? b : n)
const lerp = (a, b, t) => a + (b - a) * t
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4)

function rng(seed) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

/* The cast: built once, deterministically (same on server and client). Positions are FRACTIONS of the hero's size (x) and of the usable height above
   and below the stack (u: 0 = top of the hero, 1 = bottom), turned into pixels on every tick. */
function buildCast() {
  const r = rng(20261130)
  const cast = []
  const pick = (a, b) => a + (b - a) * r()
  // FAR: stratified over the whole frame (5 columns x 3 bands, 14 of the 15 cells), behind the text.
  const cells = []
  for (let c = 0; c < 5; c++) for (let b = 0; b < 3; b++) cells.push([c, b])
  cells.splice(Math.floor(r() * cells.length), 1)
  cells.forEach(([c, b], i) => {
    cast.push({
      layer: 'far', kind: 'sheet', size: pick(0.5, 0.82),
      fx: (c + 0.12 + 0.76 * r()) / 5, u: (b + 0.1 + 0.8 * r()) / 3,
      rz0: pick(-6, 6), rz1: pick(-200, 200), turnsX: Math.round(pick(0, 1)), rxEnd: pick(-28, 28), ryEnd: pick(-24, 24),
      start: pick(0.0, 0.34), dur: pick(0.56, 0.7), bulge: pick(-190, 190), alpha: pick(0.1, 0.22), phase: pick(0, 6.28), detail: i % 4, bump: 0.1,
    })
  })
  // NEAR: seven bright sheets that end half cropped against the left/right edges.
  for (let i = 0; i < 7; i++) {
    const side = i % 2 === 0 ? 1 : -1
    cast.push({
      layer: 'near', kind: 'sheet', size: pick(0.92, 1.3), side,
      fx: side > 0 ? 0.95 + 0.09 * r() : -0.05 + 0.1 * r(), u: (((i * 5) % 7) + 0.15 + 0.7 * r()) / 7,
      rz0: pick(-6, 6), rz1: pick(-260, 260), turnsX: 1 + Math.round(r()), rxEnd: pick(-24, 24), ryEnd: pick(-22, 22),
      start: pick(0.02, 0.4), dur: pick(0.52, 0.62), bulge: pick(-260, 260), alpha: 1, phase: pick(0, 6.28), detail: (i + 1) % 4, bump: 0.32,
    })
  }
  // SHATTERED: three sheets that break into six shards each (triangles around one inner point) and scatter.
  for (let i = 0; i < 3; i++) {
    const side = i === 1 ? -1 : 1
    const px = pick(36, 64), py = pick(36, 64)
    const ring = [[0, 0], [100, 0], [100, pick(30, 70)], [100, 100], [0, 100], [0, pick(30, 70)]]
    // each shard's push direction is biased outward (side): the pieces scatter away from the text column
    const shards = ring.map((a, k) => {
      const b = ring[(k + 1) % ring.length]
      const cx = (a[0] + b[0] + px) / 3, cy = (a[1] + b[1] + py) / 3
      const dx = cx - 50, dy = cy - 50, len = Math.hypot(dx, dy) || 1
      return { poly: `polygon(${a[0]}% ${a[1]}%, ${b[0]}% ${b[1]}%, ${px}% ${py}%)`, cx, cy, ex: dx / len + side * 0.9, ey: dy / len, spin: pick(-170, 170), reach: pick(0.7, 1.5) }
    })
    cast.push({
      layer: 'near', kind: 'shatter', size: pick(1.0, 1.25), side, shards,
      fx: side > 0 ? 0.97 + 0.08 * r() : -0.08 + 0.1 * r(), u: [0.2, 0.5, 0.8][i] + pick(-0.05, 0.05),
      rz0: pick(-5, 5), rz1: pick(-120, 120), turnsX: 1, rxEnd: pick(-18, 18), ryEnd: pick(-18, 18),
      start: pick(0.0, 0.16), dur: pick(0.6, 0.68), bulge: pick(-220, 220), alpha: 1, phase: pick(0, 6.28), detail: 0, bump: 0.28,
    })
  }
  return cast
}
const CAST = buildCast()
const FAR = CAST.filter((c) => c.layer === 'far')
const NEAR = CAST.filter((c) => c.layer === 'near')

/* The stack's sheet width, the same formula as the CSS clamp in GraspoPile (30vw between 96 and 116 px). */
const pileSheetWidth = () => clamp((window.innerWidth || 390) * 0.3, 96, 116)

/* ── a sheet's face: print-industry details on some, a soft crease, and a shade layer that darkens it as it turns edge-on ── */
function Face({ detail }) {
  const stroke = 'rgba(10,10,11,0.4)'
  return (
    <>
      {detail === 1 && (
        <>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="absolute left-1.5 top-1.5 h-2 w-2"><path d="M1 6V1H6" stroke={stroke} strokeWidth="0.8" fill="none" /></svg>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="absolute bottom-1.5 right-1.5 h-2 w-2"><path d="M15 10v5h-5" stroke={stroke} strokeWidth="0.8" fill="none" /></svg>
        </>
      )}
      {detail === 2 && (
        <div className="absolute bottom-[10%] left-[12%] flex gap-[2px]">
          {['#00AEEF', '#EC008C', '#FFE000', '#111111'].map((c) => <span key={c} style={{ background: c, width: '4px', height: '4px', opacity: 0.75 }} />)}
        </div>
      )}
      {detail === 3 && <div className="absolute rounded-[1px]" style={{ right: '14%', top: '12%', width: '16%', height: '10%', background: `${ACCENT}55` }} />}
      <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-px bg-black/[0.07]" />
      <div data-shade aria-hidden="true" className="absolute inset-0 bg-black" style={{ opacity: 0 }} />
    </>
  )
}

const baseStyle = (size) => ({ width: `calc(var(--sw) * ${size})`, aspectRatio: '210 / 297', opacity: 0, willChange: 'transform, opacity', transformStyle: 'preserve-3d' })

function Sheet({ cfg, innerRef }) {
  return (
    <div ref={innerRef} className="absolute left-0 top-0 overflow-hidden rounded-[2px]" style={{ ...baseStyle(cfg.size), background: SHEET_BG, boxShadow: SHEET_SHADOW }}>
      <Face detail={cfg.detail} />
    </div>
  )
}

function ShatteredSheet({ cfg, innerRef }) {
  return (
    <div ref={innerRef} className="absolute left-0 top-0" style={baseStyle(cfg.size)}>
      {cfg.shards.map((s, k) => (
        <div key={k} data-shard className="absolute inset-0" style={{ clipPath: s.poly, background: `linear-gradient(${150 + k * 23}deg, #faf7ef 0%, #efe8d8 55%, #e0d6bf 100%)`, transformOrigin: `${s.cx}% ${s.cy}%`, willChange: 'transform' }} />
      ))}
    </div>
  )
}

/* ── placement: one sheet (or shatter group) at burst progress tg (0..1) ── */
function place(el, cfg, tg, p, g) {
  if (!el) return
  const t = remap(tg, cfg.start, cfg.start + cfg.dur)
  const e = easeOutQuart(t)
  const w = g.sw * cfg.size, h = w * ASPECT // layout box of the sheet; on a phone everything flying is smaller (g.k) and lands further out, so the copy and buttons stay clear
  // landing spot, in px of the hero frame
  const tx = (cfg.layer === 'near' ? cfg.fx + (g.narrow ? cfg.side * (cfg.kind === 'shatter' ? 0.11 : 0.04) : 0) : cfg.fx) * g.W
  const ty = g.yLo + cfg.u * (g.yHi - g.yLo)
  const dx = tx - g.ox, dy = ty - g.oy, len = Math.hypot(dx, dy) || 1
  const arc = Math.sin(Math.PI * t) * cfg.bulge
  const sway = t >= 1 ? Math.sin(p * 7 + cfg.phase) : 0 // after landing: a slow drift that follows the scroll
  const swayAmp = cfg.layer === 'far' ? 7 : 4
  const x = g.ox + dx * e + (-dy / len) * arc + sway * swayAmp
  const y = g.oy + dy * e + (dx / len) * arc + Math.cos(p * 6 + cfg.phase) * swayAmp * (t >= 1 ? 1 : 0)
  const rz = lerp(cfg.rz0, cfg.rz1, e) + sway * 2.5
  const rx = cfg.rxEnd + cfg.turnsX * 360 * (1 - e)
  const ry = cfg.ryEnd + cfg.turnsX * 180 * (1 - e)
  const scale = lerp(1 / cfg.size, 1, easeOutCubic(t)) * (1 + cfg.bump * Math.sin(Math.PI * t)) * (cfg.layer === 'near' ? lerp(1, g.k, easeOutCubic(t)) : 1)
  el.style.transform = `translate3d(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0) rotateZ(${rz.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(${scale.toFixed(3)})`
  el.style.opacity = cfg.layer === 'far' ? String(lerp(1, cfg.alpha, remap(t, 0.12, 0.8)).toFixed(3)) : String(lerp(1, 0.96, remap(t, 0.5, 1)).toFixed(3))
  if (cfg.kind === 'sheet') {
    const shade = el.querySelector('[data-shade]')
    if (shade) shade.style.opacity = ((1 - Math.abs(Math.cos((rx * Math.PI) / 180) * Math.cos((ry * Math.PI) / 180))) * 0.6).toFixed(3)
  } else {
    const explode = easeOutCubic(remap(t, 0, 0.6)), drift = remap(t, 0.2, 1)
    const shards = el.children
    for (let k = 0; k < cfg.shards.length; k++) {
      const s = cfg.shards[k]
      const r = (explode * 0.75 + drift * 0.25) * w * s.reach * g.k * (g.narrow ? 0.5 : 0.85)
      shards[k].style.transform = `translate3d(${(s.ex * r).toFixed(1)}px, ${(s.ey * r).toFixed(1)}px, 0) rotateZ(${(s.spin * explode).toFixed(1)}deg)`
    }
  }
}

/* The stack under the buttons: it reserves the space, and is where the burst starts. The flash and the ring live here. */
export function GraspoPile() {
  const sheets = [0, 1, 2, 3, 4, 5]
  return (
    <div
      data-paper-pile
      aria-hidden="true"
      className="pointer-events-none relative mx-auto mt-2 w-full"
      style={{ '--sw': 'clamp(96px, 30vw, 116px)', height: 'calc(var(--sw) * 1.4143 + 66px)' }}
    >
      <div data-paper-glow className="absolute left-1/2 rounded-full" style={{ bottom: '0px', width: 'calc(var(--sw) * 3)', aspectRatio: '1 / 1', transform: 'translateX(-50%)', background: `radial-gradient(circle, ${ACCENT}55 0%, ${ACCENT}00 68%)`, opacity: 0.16 }} />
      <div data-paper-ring className="absolute left-1/2 rounded-full border" style={{ bottom: 'calc(var(--sw) * 0.7)', width: 'calc(var(--sw) * 1.2)', aspectRatio: '1 / 1', borderColor: `${ACCENT}99`, transform: 'translate(-50%, 50%) scale(0.2)', opacity: 0 }} />
      {sheets.map((i) => (
        <div
          key={i}
          className="absolute rounded-[2px]"
          style={{ width: 'var(--sw)', aspectRatio: '210 / 297', left: `calc(50% - var(--sw) / 2 + ${(i % 2 ? 1 : -1) * i * 0.7}px)`, bottom: `${2 + i * 2.6}px`, transform: `rotate(${[-1.4, 1.1, -0.6, 1.5, -1.2, -4][i]}deg)`, background: SHEET_BG, boxShadow: SHEET_SHADOW, zIndex: i }}
        />
      ))}
    </div>
  )
}

/* The two full-hero layers. Render once, as a direct child of the hero <section> (which clips them), BEFORE the text container. */
export default function GraspoHeroScene() {
  const reducedMotion = usePrefersReducedMotion()
  const farLayer = useRef(null)
  const nearLayer = useRef(null)
  const pileRef = useRef(null)
  const els = useRef({ far: [], near: [] })

  useEffect(() => {
    const section = farLayer.current?.closest('section')
    pileRef.current = section ? section.querySelector('[data-paper-pile]') : null
  }, [])

  const render = useCallback((tg, p) => {
    const layer = farLayer.current, pile = pileRef.current
    if (!layer || !pile) return
    const L = layer.getBoundingClientRect(), P = pile.getBoundingClientRect()
    const sw = pileSheetWidth()
    const W = L.width, H = L.height
    const ox = P.left + P.width / 2 - L.left
    const oy = P.top + P.height - sw * ASPECT * 0.5 - 18 - L.top // the centre of the stack's top sheet
    const narrow = W < 700
    const g = { W, H, ox, oy, sw, narrow, k: narrow ? 0.78 : 1, yLo: Math.max(H * 0.03, oy - 1000), yHi: H * 0.985 }
    layer.style.setProperty('--sw', `${sw}px`)
    nearLayer.current?.style.setProperty('--sw', `${sw}px`)
    FAR.forEach((cfg, i) => place(els.current.far[i], cfg, tg, p, g))
    NEAR.forEach((cfg, i) => place(els.current.near[i], cfg, tg, p, g))
    // the flash and the ring at the stack
    const glow = pile.querySelector('[data-paper-glow]'), ring = pile.querySelector('[data-paper-ring]')
    const burst = remap(tg, 0, 0.5)
    if (glow) glow.style.opacity = String((0.16 + 0.5 * Math.sin(Math.PI * clamp(burst * 1.4, 0, 1))).toFixed(3))
    if (ring) {
      const rt = remap(tg, 0.0, 0.42)
      ring.style.transform = `translate(-50%, 50%) scale(${(0.2 + 8 * easeOutCubic(rt)).toFixed(3)})`
      ring.style.opacity = rt > 0 && rt < 1 ? String(((1 - rt) * 0.55).toFixed(3)) : '0'
    }
  }, [])

  const onTick = useCallback((p) => render(remap(p, BURST_FROM, BURST_TO), p), [render])
  useScrollDriver(pileRef, onTick, { disabled: reducedMotion, viewportRange: [0.95, 0.1] })

  useEffect(() => {
    if (!reducedMotion) return undefined
    const draw = () => render(1, 1) // the finished composition, drawn once and again on resize
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [reducedMotion, render])

  const layerClass = 'pointer-events-none absolute inset-0'
  const layerStyle = { '--sw': '116px', perspective: '900px', perspectiveOrigin: '50% 50%' }
  return (
    <>
      <div ref={farLayer} aria-hidden="true" className={`${layerClass} z-0`} style={layerStyle}>
        {FAR.map((cfg, i) => <Sheet key={i} cfg={cfg} innerRef={(el) => { els.current.far[i] = el }} />)}
      </div>
      <div ref={nearLayer} aria-hidden="true" className={`${layerClass} z-20`} style={layerStyle}>
        {NEAR.map((cfg, i) => (cfg.kind === 'sheet'
          ? <Sheet key={i} cfg={cfg} innerRef={(el) => { els.current.near[i] = el }} />
          : <ShatteredSheet key={i} cfg={cfg} innerRef={(el) => { els.current.near[i] = el }} />))}
      </div>
    </>
  )
}
