import { useEffect, useRef, useState } from 'react'

/* Shared scroll-reveal controller (mobile round 3, after the owner saw lower sections stay black/blank on a phone).

   Why sections stayed blank: every section hid itself with opacity 0 until an IntersectionObserver reported it, and most of them started hidden IN THE SERVER HTML. So a section was invisible
   (1) until the JavaScript had downloaded and hydrated, (2) whenever the observer callback was late (a busy main thread during hydration or video start, momentum scrolling in iOS Safari)
   or never fired (a block taller than its threshold, a jump to an anchor), and (3) it faded in only AFTER it was already on screen (a 0.7 s fade, plus a stagger delay).

   Rules now:
   • the server HTML and the first client render are VISIBLE (`initial: true`), so content never depends on JavaScript to be seen; after hydration only blocks that are clearly below the fold are
     hidden, and they are revealed BEFORE they arrive (`ahead` = a fraction of the screen below the fold), so the fade is finished when the visitor reaches them;
   • anything already above the fold or already scrolled past is shown at once (never left hidden behind the visitor);
   • three independent triggers, so a missed one cannot leave a block hidden: the observer, a scroll/resize/pageshow/hashchange/visibility check, and a 200 ms sweep that runs only while something
     is still hidden;
   • no viewport to measure, no IntersectionObserver, or prefers-reduced-motion: everything is shown immediately (no hiding, no transition). */

const AHEAD = 0.45 // reveal when a block is within 45% of a screen below the visible area
const pending = new Map() // element -> { fire, ahead }
let io = null
let sweepTimer = null
let wired = false
let raf = 0

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function isNear(el, ahead) {
  const vh = window.innerHeight || document.documentElement.clientHeight || 0
  if (!vh) return true
  const r = el.getBoundingClientRect()
  return r.top < vh * (1 + ahead) // above the fold, on screen or just below: all count (a block already scrolled past has a negative top)
}

function release(el) {
  const entry = pending.get(el)
  if (!entry) return
  pending.delete(el)
  io?.unobserve(el)
  entry.fire()
  if (!pending.size) stopSweep()
}

function sweep() {
  raf = 0
  for (const [el, { ahead }] of [...pending]) if (!el.isConnected || isNear(el, ahead)) release(el)
}

function schedule() { if (!raf) raf = requestAnimationFrame(sweep) }
function stopSweep() { if (sweepTimer) { clearInterval(sweepTimer); sweepTimer = null } }

function wire() {
  if (wired || typeof window === 'undefined') return
  wired = true
  const on = (t, e, o) => t.addEventListener(e, schedule, o)
  on(window, 'scroll', { passive: true }); on(window, 'resize'); on(window, 'pageshow'); on(window, 'hashchange'); on(window, 'load'); on(window, 'touchend', { passive: true }); on(document, 'visibilitychange')
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((entries) => { for (const e of entries) if (e.isIntersecting) release(e.target) }, { rootMargin: `0px 0px ${Math.round(AHEAD * 100)}% 0px`, threshold: 0 })
  }
}

/* Calls `fire()` once, as soon as `el` is within `ahead` of the viewport. Returns a cancel function. */
export function whenNear(el, fire, ahead = AHEAD) {
  if (!el || typeof window === 'undefined') { fire(); return () => {} }
  if (isNear(el, ahead)) { fire(); return () => {} }
  wire()
  pending.set(el, { fire, ahead })
  io?.observe(el)
  if (!sweepTimer) sweepTimer = setInterval(sweep, 200)
  return () => { pending.delete(el); io?.unobserve(el); if (!pending.size) stopSweep() }
}

/* [ref, visible]: `visible` is true on the server and the first client render, turns false only for a block that is far below the fold, and returns to true before it arrives.
   `initial: false` keeps a block hidden until it is reached (a chart that should grow on arrival), still with every trigger above. */
export function useReveal({ initial = true, ahead = AHEAD } = {}) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el || reduced() || !window.innerHeight || typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined }
    if (isNear(el, ahead)) { setVisible(true); return undefined }
    setVisible(false)
    return whenNear(el, () => setVisible(true), ahead)
  }, [ahead])
  return [ref, visible]
}
