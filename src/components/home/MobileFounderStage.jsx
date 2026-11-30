import { useCallback, useEffect, useRef, useState } from 'react'
import { attachHls } from '../../lib/hls.js'
import { posterUrl, hlsUrl, captionOf } from '../../content/portfolio.js'
import { posterImage, posterForSlot, FOUNDER_PHONE_SIZES, FOUNDER_PHONE_LANDSCAPE_SIZES } from '../../lib/images.js'
import { HeroPlayerControls } from '../ugc/CreatorVideoStage.jsx'
import { useAutoplayAllowed, useVideoHealth, useFullscreen, useChosenPoster } from '../ugc/creatorVideo.jsx'
import { isRtlPage, stepOfArrow, stepOfSwipe } from '../../lib/rtl.js'
import { useTr } from '../../i18n/tr.js'
import ViewsBadge from '../ugc/ViewsBadge.jsx'
import Img from '../ui/Img.jsx'

/* THE FOUNDER EXPERIENCE ON A PHONE (below 640 px only; the desktop rotary is untouched and is not rendered on a phone).

   A luxury product exhibition instead of a crowded gallery: ONE live video at a time, centred on the lit circular platform; the next and previous frames stand behind it as dimmed posters (a deck that rotates when the visitor moves on). Previous / next arrows stand
   OUTSIDE the frame (in the gutters on either side), a counter ("1 / 3", the real number of videos) and one dot per video sit below the platform, and a horizontal swipe on the frame changes video (vertical
   scrolling and the seek bar are never taken over: `touch-action: pan-y`, and a swipe that starts on a control or is mostly vertical is ignored).
   Frames keep the video's own aspect ratio: 9:16 for vertical videos (50 vw wide), 16:9 for the French landscape videos (66 vw wide), never one forced into the other.
   PERFORMANCE   exactly one <video> element exists (the active one); it has no source until the visitor starts it or the stage is reached, and it is replaced (stream destroyed, element removed) when the
                 visitor moves on, so inactive videos cost nothing: no network, no decoder. The two frames standing behind the live one are poster images, and moving on is one Web Animations transition (transform, opacity, z-index): no 3D, no perspective, no per-frame JavaScript.
   PLAYBACK      the same rules as the desktop stage: the first video starts muted once the stage is reached (never with reduced motion or data saver), everything pauses when the stage leaves the screen, a video
                 the visitor selects starts (muted unless they turned sound on), and the player UI is the shared hero player (play, seek, sound, full screen). */

const rawPoster = (item) => item.homeStagePoster ?? posterUrl(item)

/* The studio, drawn for one video on a phone: the same dark olive room, lime ring light and two-tier lit podium as the desktop scene, composed vertically. Decorative (aria-hidden), CSS only. */
function MobileStudio() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ WebkitMaskImage: 'linear-gradient(180deg, transparent 0, #000 14%, #000 86%, transparent 100%)', maskImage: 'linear-gradient(180deg, transparent 0, #000 14%, #000 86%, transparent 100%)' }}>
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 70% 38% at 50% 6%, rgba(72,84,24,0.34), transparent 72%), linear-gradient(180deg, #11120b 0%, #16170d 52%, #0d0e09 100%)' }} />
      {/* the walls: near-black at the start edge, lit olive at the far edge (as in the room) */}
      <div className="absolute -left-[38%] top-[8%] h-[58%] w-[70%] rounded-[50%]" style={{ background: 'radial-gradient(ellipse 70% 80% at 30% 50%, #030304 0%, #07080a 58%, rgba(18,20,10,0) 100%)' }} />
      <div className="absolute -right-[42%] top-[10%] h-[60%] w-[72%] rounded-[50%]" style={{ background: 'radial-gradient(ellipse 80% 80% at 78% 48%, rgba(85,96,34,0.85) 0%, rgba(54,60,23,0.6) 46%, rgba(26,29,14,0) 100%)' }} />
      {/* the lime ring light across the ceiling */}
      <div className="absolute left-1/2 top-[-34px] h-[96px] w-[118%] -translate-x-1/2 rounded-[50%]" style={{ borderBottom: '3px solid rgba(244,255,190,0.92)', filter: 'drop-shadow(0 0 7px rgba(213,255,64,0.7)) drop-shadow(0 4px 14px rgba(180,225,40,0.28))', WebkitMaskImage: 'linear-gradient(90deg, rgba(0,0,0,0.5) 0, #000 14%, #000 86%, rgba(0,0,0,0.5) 100%)', maskImage: 'linear-gradient(90deg, rgba(0,0,0,0.5) 0, #000 14%, #000 86%, rgba(0,0,0,0.5) 100%)' }} />
      {/* light falling on the stage */}
      <div className="absolute left-1/2 top-[3%] h-[46%] w-[86%] -translate-x-1/2" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(190,235,60,0.13), transparent 70%)' }} />
    </div>
  )
}

/* The circular platform the video stands on: lower tier, upper tier with a bright rim, lime light spilling onto the floor. Height 92 px; the frame overlaps its upper tier. */
function Platform() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative mx-auto h-[96px] w-full max-w-[460px]">
      <div className="absolute left-1/2 top-[42px] h-[40px] w-[104%] -translate-x-1/2 rounded-[50%]" style={{ background: 'radial-gradient(ellipse, rgba(0,0,0,0.78), transparent 72%)', filter: 'blur(8px)' }} />
      <div className="absolute left-1/2 top-[8px] h-[58px] w-[92%] -translate-x-1/2 rounded-[50%]" style={{ background: 'radial-gradient(ellipse 50% 50% at 50% 22%, rgba(205,245,70,0.3), rgba(120,150,30,0.1) 48%, transparent 74%)' }} />
      <div className="absolute left-1/2 top-[22px] h-[44px] w-[92%] -translate-x-1/2 rounded-[50%]" style={{ background: 'linear-gradient(90deg, #5a5e38 0%, #383c20 14%, #23261a 50%, #383c20 86%, #5a5e38 100%)', borderBottom: '3px solid rgba(196,232,84,0.7)', boxShadow: 'inset 0 2px 6px rgba(222,232,160,0.42), 0 6px 0 -1px #2e321e, 0 12px 0 -1px #181a0f, 0 17px 0 -1px #0a0b07, 0 18px 0 -1px rgba(150,182,48,0.4), 0 24px 26px -6px rgba(0,0,0,0.95)' }} />
      <div className="absolute left-1/2 top-[8px] h-[36px] w-[76%] -translate-x-1/2 rounded-[50%]" style={{ background: 'linear-gradient(90deg, #6b7048 0%, #3a3f22 12%, #1f2312 50%, #3a3f22 88%, #6b7048 100%)', borderBottom: '4px solid rgba(244,255,196,0.98)', boxShadow: 'inset 0 3px 8px rgba(225,240,150,0.34), 0 6px 0 -1px #343920, 0 12px 0 -1px #1c1f11, 0 0 30px rgba(190,240,60,0.42)' }} />
    </div>
  )
}

const Chevron = ({ dir }) => (
  <svg viewBox="0 0 12 12" className="h-[18px] w-[18px]" fill="none" aria-hidden="true"><path d={dir === 'left' ? 'M8 2L4 6l4 4' : 'M4 2l4 4-4 4'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

/* THE STACK. The videos are three framed screens stacked like a deck: the front one is the live player, the next and the previous one stand behind it, a little to each side, dimmed, showing their posters only
   (no video, no stream, no decoder: still images). Moving on ROTATES the deck: the front frame swings away to the side its arrow points to and settles behind, the card that was behind it grows and comes forward and
   takes its place, and the third one slips behind to the other side. The whole frame (bezel, screen, controls) is what moves; the stage keeps its size (the frames are absolutely placed in a box that never changes).
   Arrow direction and rotation direction always agree, in Arabic too (the arrow on the left is "next" there, so the next card waits on the left). The one <video> lives in the front frame and starts on the same
   tap; the outgoing video and its sound stop at once (the frame that swings away holds a still of its last picture). Web Animations API: transform, opacity and z-index only. Reduced motion: no animation. */
export const STACK_MS = 640
export const STACK_EASE = 'cubic-bezier(0.22, 0.9, 0.24, 1)'
const SLOT_X = 28 // % of the frame's width the neighbours stand to each side (a little less on landscape frames, see slotX)
const poseOf = (role, d0, landscape) => {
  const x = (landscape ? 20 : SLOT_X) * d0
  if (role === 'front') return { t: 'translate3d(0,0,0) scale(1) rotate(0deg)', shade: 0, o: 1, z: 3 }
  if (role === 'next') return { t: `translate3d(${x}%,2.5%,0) scale(0.86) rotate(${5 * d0}deg)`, shade: 0.55, o: 1, z: 2 }
  if (role === 'prev') return { t: `translate3d(${-x}%,2.5%,0) scale(0.86) rotate(${-5 * d0}deg)`, shade: 0.55, o: 1, z: 2 }
  return { t: 'translate3d(0,4%,0) scale(0.72) rotate(0deg)', shade: 0.7, o: 0, z: 1 } // more than three videos: the others wait behind the deck, invisible
}
const roleOf = (i, index, n) => (i === index ? 'front' : i === (index + 1) % n ? 'next' : n > 2 && i === (index - 1 + n) % n ? 'prev' : 'hidden')

const BEZEL_BG = 'linear-gradient(150deg, #a9ac9a 0%, #3a3c33 28%, #17181a 55%, #4a4d40 100%)'
const BEZEL_SHADOW = '0 0 0 1px rgba(213,255,64,0.7), 0 0 22px 2px rgba(213,255,64,0.3), 0 26px 34px -18px rgba(0,0,0,1), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 0 0 1px rgba(255,255,255,0.1)'
/* One framed screen (the device): the live one and the three poster-only ones are the same object. `shade` is a dimming layer, `children` is what is on the screen. */
function Bezel({ landscape, shadeRef, children }) {
  return (
    <div className={`relative h-full w-full ${landscape ? 'rounded-[2.6%/4.6%] p-[1.4%]' : 'rounded-[12%/6.7%] p-[2.5%]'} ring-1 ring-lime/60`} style={{ background: BEZEL_BG, boxShadow: BEZEL_SHADOW }}>
      <div className={`relative h-full w-full overflow-hidden ${landscape ? 'rounded-[2%/3.6%]' : 'rounded-[10%/5.6%]'} bg-black`}>
        {children}
        <span ref={shadeRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[12] bg-black" style={{ opacity: 0 }} />
        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 z-10 ${landscape ? 'rounded-[2%/3.6%]' : 'rounded-[10%/5.6%]'} ring-1 ring-inset ring-white/10`} />
      </div>
    </div>
  )
}

export default function MobileFounderStage({ items, label, autoPlayOnView = false, landscape = false }) {
  const tr = useTr()
  const rtl = isRtlPage()
  const n = items.length
  const [index, setIndex] = useState(0)
  const [inView, setInView] = useState(false)
  const [armed, setArmed] = useState(false) // a stream has been attached at least once
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [progress, setProgress] = useState(0)
  const [blocked, setBlocked] = useState(false)
  const [mounted, setMounted] = useState(false)
  const autoAllowed = useAutoplayAllowed()
  const root = useRef(null)
  const frameRef = useRef(null) // the live frame (front of the deck): bezel, screen, the one <video>, controls
  const frameShade = useRef(null)
  const cards = useRef({}) // id -> { el, shade, snap }: the poster-only frames of the deck
  const running = useRef([]) // animations of the transition in progress (rapid taps finish them first)
  const ref = useRef(null) // THE one <video>: it stays for the life of the stage and changes source, so a tap can start it inside the gesture
  const stream = useRef(null)
  const indexRef = useRef(0)
  const mutedRef = useRef(true)
  mutedRef.current = muted
  const inViewRef = useRef(false)
  inViewRef.current = inView
  const userPaused = useRef(false)
  const switching = useRef(false) // a video change is in progress: the pause of the outgoing stream is not the visitor's
  const drag = useRef(null)
  const health = useVideoHealth(ref, 'founder', mounted)
  const itemAt = (i) => items[((i % n) + n) % n]
  /* ONE poster file per frame. The live frame's <img> (server-rendered) carries srcset + sizes and the browser picks the variant for this screen; everything that exists only in the browser (the other frames of the
     deck, the <video> poster, the pre-decode) names the variant the browser would pick for the same slot, so a frame's poster is downloaded once (src/lib/images.js). */
  const slotPx = () => (landscape ? Math.min(window.innerWidth * 0.66, 320) : Math.min(window.innerWidth * 0.5 - 12, 208))
  const posterFor = (it) => posterForSlot(rawPoster(it), slotPx())
  const liveImg = useRef(null)

  useEffect(() => { setMounted(true) }, [])
  // every poster is decoded before it is needed, so a screen never slides in blank
  useEffect(() => { if (mounted) items.forEach((it) => { const im = new Image(); im.src = posterFor(it) }) }, [mounted]) // eslint-disable-line react-hooks/exhaustive-deps

  /* Point the one <video> at an item and start it. Called inside the visitor's tap (arrows, dots, swipe, play) and, for the very first video, by the stage being reached. The outgoing stream is destroyed and the
     element paused first, in the same call, so nothing of the previous video can keep playing or sounding. */
  const startItem = useCallback((it, { auto = false } = {}) => {
    const v = ref.current
    if (!v) return
    stream.current?.destroy(); stream.current = null
    switching.current = !auto; if (!auto) window.setTimeout(() => { switching.current = false }, 3000)
    v.pause(); v.removeAttribute('src'); try { v.load() } catch { /* nothing to reset */ }
    if (it.source.cloudflareId) { const h = attachHls(v, hlsUrl(it), { fastStart: true }); stream.current = { destroy: () => h.destroy() } } else v.src = it.source.mp4
    v.muted = mutedRef.current // the visitor's sound choice; a refusal falls back to muted
    v.poster = posterFor(it)
    setArmed(true); setBlocked(false); userPaused.current = false
    const play = () => {
      if (auto && !inViewRef.current) return // an automatic start never begins off screen (a quick scroll past the stage); the in-view effect starts it when it returns
      health.markStart()
      v.play().then(() => setBlocked(false)).catch((err) => {
        if (err && err.name === 'NotAllowedError') {
          switching.current = false
          if (!v.muted) { v.muted = true; setMuted(true); v.play().then(() => setBlocked(false)).catch((e2) => { if (e2 && e2.name === 'NotAllowedError') setBlocked(true) }) }
          else setBlocked(true) // refused even muted (Low Power Mode): the big play button is drawn
        }
      })
    }
    play()
    v.addEventListener('canplay', play, { once: true })
  }, [health])

  // the one element's events (set once)
  useEffect(() => {
    const v = ref.current
    if (!v) return undefined
    const on = () => { switching.current = false; if (!inViewRef.current) { v.pause(); return } setPlaying(true) }
    const off = () => { if (!switching.current) setPlaying(false) }
    const time = () => setProgress(v.duration ? v.currentTime / v.duration : 0)
    v.addEventListener('playing', on); v.addEventListener('pause', off); v.addEventListener('timeupdate', time)
    return () => { v.removeEventListener('playing', on); v.removeEventListener('pause', off); v.removeEventListener('timeupdate', time); stream.current?.destroy(); stream.current = null }
  }, [mounted])
  useEffect(() => { if (ref.current) ref.current.muted = muted }, [muted, armed])

  // on screen? pauses the video when the stage leaves the screen, starts the first video once when it is reached, resumes it when it returns
  useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (!inView) { if (armed) v.pause(); return }
    if (!armed) { if (autoPlayOnView && autoAllowed && indexRef.current === 0 && mounted) startItem(itemAt(0), { auto: true }); return }
    if (!userPaused.current && v.paused && v.readyState >= 2) v.play().catch(() => {})
  }, [inView, armed, autoPlayOnView, autoAllowed, mounted]) // eslint-disable-line react-hooks/exhaustive-deps

  const fullscreen = useFullscreen(ref, { ensureStarted: () => startItem(itemAt(indexRef.current)), enabled: mounted })

  /* Move to another video. `step` is +1 (next) or -1 (previous) in the reading direction. The deck rotates (see STACK_MS above); the new video starts in this same call, the outgoing one is stopped by startItem. */
  const go = useCallback((target, step) => {
    const t = ((target % n) + n) % n
    if (t === indexRef.current) return
    const from = indexRef.current
    const d0 = rtl ? -1 : 1 // the side "next" stands on: the right in left-to-right pages, the left in Arabic
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const v = ref.current
    // a transition still running (rapid taps) is brought to its end first, so the next one starts from a settled deck
    running.current.forEach((a) => { try { a.finish() } catch { /* already finished */ } }); running.current = []
    if (!reduced) {
      const run = (el, keys) => { const a = el?.animate?.(keys, { duration: STACK_MS, easing: STACK_EASE }); if (a) running.current.push(a) }
      // a still of the picture that is leaving, drawn onto the frame that swings away (when the browser lets the video be read; its poster otherwise)
      const leaving = cards.current[itemAt(from).id]
      if (leaving?.snap) {
        leaving.snap.replaceChildren()
        try { if (v && v.videoWidth > 0 && v.readyState >= 2) { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.className = 'absolute inset-0 h-full w-full object-cover'; leaving.snap.appendChild(c); window.setTimeout(() => leaving.snap?.replaceChildren(), STACK_MS + 120) } } catch { /* poster stays */ }
      }
      items.forEach((it, i) => {
        const o = roleOf(i, from, n); const nw = roleOf(i, t, n)
        if (o === nw) return
        const rec = cards.current[it.id]
        const po = poseOf(o, d0, landscape); const pn = poseOf(nw, d0, landscape)
        if (i === t) { // the card that comes forward: the live frame grows out of the slot it stood in
          run(frameRef.current, [
            { offset: 0, transform: po.t, opacity: po.o, zIndex: 3 },
            { offset: 0.42, zIndex: 3 },
            { offset: 0.5, zIndex: 10 },
            { offset: 1, transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, zIndex: 10 },
          ])
          run(frameShade.current, [{ opacity: po.shade }, { opacity: 0 }])
          return
        }
        if (!rec?.el) return
        let keys
        if (o === 'front') { // the old front frame swings out to the side of its new slot, then settles behind
          const side = nw === 'next' ? d0 : -d0
          const mid = `translate3d(${side * 62}%,-3%,0) scale(0.94) rotate(${side * 13}deg)`
          keys = [
            { offset: 0, transform: po.t, opacity: 1, zIndex: 9, visibility: 'visible' },
            { offset: 0.45, transform: mid, opacity: 1, zIndex: 9, visibility: 'visible' },
            { offset: 0.5, transform: mid, opacity: 1, zIndex: 2, visibility: 'visible' },
            { offset: 1, transform: pn.t, opacity: pn.o, zIndex: pn.z, visibility: 'visible' },
          ]
        } else if ((o === 'next' && nw === 'prev') || (o === 'prev' && nw === 'next')) { // the third card slips behind the deck to the other side
          keys = [
            { offset: 0, transform: po.t, opacity: 1, zIndex: 2, visibility: 'visible' },
            { offset: 0.5, transform: 'translate3d(0,4%,0) scale(0.74) rotate(0deg)', opacity: 1, zIndex: 2, visibility: 'visible' },
            { offset: 1, transform: pn.t, opacity: 1, zIndex: 2, visibility: 'visible' },
          ]
        } else keys = [{ transform: po.t, opacity: po.o, zIndex: po.z, visibility: 'visible' }, { transform: pn.t, opacity: pn.o, zIndex: pn.z, visibility: 'visible' }]
        run(rec.el, keys)
        run(rec.shade, [{ opacity: po.shade }, { opacity: pn.shade }])
      })
    }
    indexRef.current = t
    setIndex(t); setProgress(0) // `playing` is kept: the next video starts by itself, so no play button flashes between two videos
    startItem(itemAt(t))
  }, [n, rtl, startItem, items, landscape]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = () => {
    if (!armed) { startItem(itemAt(indexRef.current)); return }
    const v = ref.current
    if (!v) return
    if (v.paused) { userPaused.current = false; v.play().catch(() => {}) } else { userPaused.current = true; v.pause() }
  }
  const seek = (fraction) => {
    const v = ref.current
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return
    v.currentTime = fraction * v.duration
    setProgress(fraction)
  }

  const onKeyDown = (e) => {
    const step = stepOfArrow(e.key)
    if (step) { e.preventDefault(); go(indexRef.current + step, step) }
  }
  // the player's own bar and full-screen button stop their pointer events (HeroPlayerControls), so a drag on the seek bar can never become a swipe; the big play overlay does not, so a swipe may start on it
  const onPointerDown = (e) => { drag.current = e.target.closest('input') ? null : { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e) => {
    const d = drag.current; drag.current = null
    if (!d) return
    const mx = e.clientX - d.x; const my = e.clientY - d.y
    if (Math.abs(mx) > 45 && Math.abs(mx) > 1.5 * Math.abs(my)) { const s = stepOfSwipe(mx); go(indexRef.current + s, s) }
  }

  const item = items[index]
  const livePoster = posterImage(rawPoster(item), landscape ? FOUNDER_PHONE_LANDSCAPE_SIZES : FOUNDER_PHONE_SIZES)
  const liveVideoPoster = useChosenPoster(liveImg, livePoster)
  const d0 = rtl ? -1 : 1
  const prevStep = stepOfArrow('ArrowLeft'); const nextStep = stepOfArrow('ArrowRight')
  const showLabel = (a, b) => `${tr('Show video')} ${a} ${tr('of')} ${b}`
  const wrapW = landscape ? 'min(66vw, 320px)' : 'min(50vw, 220px)'

  return (
    <div
      ref={root}
      id="showcase-stage-mobile"
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="relative overflow-hidden pb-7 pt-9 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lime/60"
    >
      <MobileStudio />
      <div className="relative z-10">
        {/* the frame, with the arrows OUTSIDE it, in the gutters on either side */}
        <div className="relative z-10 touch-pan-y select-none" onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => { drag.current = null }}>
          <div className="relative mx-auto" style={{ width: wrapW }}>
            <div className="group relative z-10">
              {/* a soft lime glow behind the deck: present, never overpowering (it stays where it is while the frames rotate) */}
              <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[118%] w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-[46%]" style={{ background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(213,255,64,0.22) 0%, rgba(213,255,64,0.1) 58%, rgba(213,255,64,0) 100%)', filter: 'blur(22px)' }} />
              {/* the deck: a box that never changes size; the frames are placed inside it and only transform */}
              <div className="relative">
                <div aria-hidden="true" className={landscape ? 'aspect-video' : 'aspect-[9/16]'} />
                {/* the other frames of the deck: posters only, behind the live frame (browser only: the server HTML holds the live frame alone) */}
                {mounted && items.map((it, i) => {
                  const role = roleOf(i, index, n); const pose = poseOf(role, d0, landscape)
                  return (
                    <div key={it.id} ref={(el) => { cards.current[it.id] = el ? { el, shade: el.querySelector('[data-shade]'), snap: el.querySelector('[data-snap]') } : undefined }} aria-hidden="true" className="pointer-events-none absolute inset-0 will-change-transform" style={{ transform: pose.t, opacity: pose.o, zIndex: pose.z, visibility: role === 'front' ? 'hidden' : 'visible' }}>
                      <Bezel landscape={landscape}>
                        <Img src={posterFor(it)} decorative="back card of the hero deck (aria-hidden); the live frame in front carries the description" width={landscape ? 720 : 405} height={landscape ? 405 : 720} decoding="async" draggable="false" className="absolute inset-0 h-full w-full object-cover" />
                        <div data-snap="" className="absolute inset-0" />
                        <span data-shade="" className="absolute inset-0 z-[13] bg-black" style={{ opacity: pose.shade }} />
                      </Bezel>
                    </div>
                  )
                })}
                {/* the live frame: the front of the deck */}
                <div ref={frameRef} className="absolute inset-0 will-change-transform" style={{ zIndex: 10 }}>
                  <Bezel landscape={landscape} shadeRef={frameShade}>
                    <Img ref={liveImg} src={livePoster.src} srcSet={livePoster.srcSet} sizes={livePoster.sizes} alt={captionOf(item)} width={landscape ? 720 : 405} height={landscape ? 405 : 720} loading="lazy" decoding="async" draggable="false" className="absolute inset-0 h-full w-full object-cover" />
                    {/* always opaque (never opacity 0): WebKit on iPhone does not present frames of a fully transparent video, which looked like a frozen picture with sound; the poster image under it shows until the first frame (no black background on the video: WebKit paints it over the poster) */}
                    {mounted && <video ref={ref} playsInline preload="none" disableRemotePlayback poster={liveVideoPoster} aria-label={captionOf(item)} className="absolute inset-0 h-full w-full object-cover" />}
                    {item.views && <ViewsBadge item={item} className="absolute inset-x-0 top-[13%] z-10 mx-auto w-fit scale-[0.72]" />}
                    <HeroPlayerControls item={item} playing={playing && !blocked} status={blocked ? 'blocked' : health.status} fullscreen={fullscreen} fsAlways muted={muted} progress={progress} barClass={armed ? '' : 'pointer-events-none opacity-0'} onTogglePlay={toggle} onToggleMute={() => setMuted((m) => !m)} onSeek={seek} />
                  </Bezel>
                </div>
              </div>
            </div>
          </div>
          {n > 1 && (
            <div dir="ltr" className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 items-center justify-between px-2">
              <button type="button" onClick={() => go(indexRef.current + prevStep, prevStep)} aria-label={rtl ? tr('Next video') : tr('Previous video')} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-lime/35 bg-black/55 text-ink shadow-[0_0_16px_rgba(213,255,64,0.12)] transition-colors active:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime">
                <Chevron dir="left" />
              </button>
              <button type="button" onClick={() => go(indexRef.current + nextStep, nextStep)} aria-label={rtl ? tr('Previous video') : tr('Next video')} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-lime/35 bg-black/55 text-ink shadow-[0_0_16px_rgba(213,255,64,0.12)] transition-colors active:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime">
                <Chevron dir="right" />
              </button>
            </div>
          )}
        </div>
        {/* the platform under the frame (the frame stands on its upper tier) */}
        <div className="relative z-0 -mt-[30px]"><Platform /></div>
        {/* pagination: one dot per video and the real counter */}
        {n > 1 && (
          <div className="mt-3 flex flex-col items-center gap-2">
            <div className="flex items-center gap-1.5">
              {items.map((it, i) => (
                <button key={it.id} type="button" onClick={() => go(i)} aria-label={showLabel(i + 1, n)} aria-current={i === index ? 'true' : undefined} className="flex h-9 w-5 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime">
                  <span className={`block h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${i === index ? 'w-5 bg-lime' : 'w-1.5 bg-white/35'}`} />
                </button>
              ))}
            </div>
            <p dir="ltr" className="text-[13px] font-medium tabular-nums tracking-[0.12em] text-ink-muted" aria-hidden="true"><span className="text-ink">{index + 1}</span> / {n}</p>
          </div>
        )}
        <span className="sr-only" aria-live="polite">{`${tr('Video')} ${index + 1} ${tr('of')} ${n}`}</span>
      </div>
    </div>
  )
}
