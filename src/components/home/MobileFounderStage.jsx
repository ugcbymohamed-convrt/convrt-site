import { useCallback, useEffect, useRef, useState } from 'react'
import { attachHls } from '../../lib/hls.js'
import { posterUrl, hlsUrl, captionOf } from '../../content/portfolio.js'
import { HeroPlayerControls } from '../ugc/CreatorVideoStage.jsx'
import { useAutoplayAllowed, useVideoHealth, useFullscreen } from '../ugc/creatorVideo.jsx'
import { isRtlPage, stepOfArrow, stepOfSwipe } from '../../lib/rtl.js'
import { useTr } from '../../i18n/tr.js'
import ViewsBadge from '../ugc/ViewsBadge.jsx'

/* THE FOUNDER EXPERIENCE ON A PHONE (below 640 px only; the desktop rotary is untouched and is not rendered on a phone).

   A luxury product exhibition instead of a crowded gallery: ONE video at a time, centred on the lit circular platform, the neighbours removed from the composition altogether. Previous / next arrows stand
   OUTSIDE the frame (in the gutters on either side), a counter ("1 / 3", the real number of videos) and one dot per video sit below the platform, and a horizontal swipe on the frame changes video (vertical
   scrolling and the seek bar are never taken over: `touch-action: pan-y`, and a swipe that starts on a control or is mostly vertical is ignored).
   Frames keep the video's own aspect ratio: 9:16 for vertical videos (50 vw wide), 16:9 for the French landscape videos (66 vw wide), never one forced into the other.
   PERFORMANCE   exactly one <video> element exists (the active one); it has no source until the visitor starts it or the stage is reached, and it is replaced (stream destroyed, element removed) when the
                 visitor moves on, so inactive videos cost nothing: no network, no decoder, no compositing. No 3D transforms, no perspective, no per-frame JavaScript: one CSS slide-and-fade on change.
   PLAYBACK      the same rules as the desktop stage: the first video starts muted once the stage is reached (never with reduced motion or data saver), everything pauses when the stage leaves the screen, a video
                 the visitor selects starts (muted unless they turned sound on), and the player UI is the shared hero player (play, seek, sound, full screen). */

const stagePoster = (item) => item.homeStagePoster ?? posterUrl(item)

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

/* ONE video. Keyed by the item, so moving on unmounts it: the stream is destroyed and the element removed. */
function MobilePlayer({ item, landscape, inView, autoStart, soundOn, enterDx }) {
  const ref = useRef(null)
  const [armed, setArmed] = useState(autoStart) // the stream is attached from the moment this is true
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(!soundOn.current) // an automatic start is always muted (browsers only allow muted autoplay)
  const [progress, setProgress] = useState(0)
  const [blocked, setBlocked] = useState(false)
  const userPaused = useRef(false)
  const inViewRef = useRef(inView)
  inViewRef.current = inView
  useEffect(() => { if (autoStart) setArmed(true) }, [autoStart]) // the stage was reached after this player mounted
  // the <video> element exists only in the browser (the server HTML is posters only, like the desktop stage), and from the first moment there, with NO source: it costs nothing, and it is what lets the full-screen
  // button be drawn before the visitor has started anything (the button needs an element to ask which fullscreen API it supports)
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  const health = useVideoHealth(ref, item.id, mounted)
  const fullscreen = useFullscreen(ref, { ensureStarted: () => setArmed(true), enabled: mounted })

  useEffect(() => {
    if (!armed) return undefined
    const v = ref.current
    if (!v) return undefined
    v.muted = muted
    let hls = null
    if (item.source.cloudflareId) hls = attachHls(v, hlsUrl(item), { fastStart: true })
    else v.src = item.source.mp4
    const play = () => {
      if (!inViewRef.current) return // never start off screen (a quick scroll past the stage): the in-view effect starts it when it returns
      if (v.paused) health.markStart()
      v.play().then(() => setBlocked(false)).catch((err) => {
        if (err && err.name === 'NotAllowedError') {
          if (!v.muted) { v.muted = true; setMuted(true); v.play().then(() => setBlocked(false)).catch((e2) => { if (e2 && e2.name === 'NotAllowedError') setBlocked(true) }) }
          else setBlocked(true)
        }
      })
    }
    play()
    v.addEventListener('canplay', play, { once: true })
    const on = () => { if (!inViewRef.current) { v.pause(); return } setPlaying(true) }
    const off = () => setPlaying(false)
    const time = () => setProgress(v.duration ? v.currentTime / v.duration : 0)
    v.addEventListener('playing', on); v.addEventListener('pause', off); v.addEventListener('timeupdate', time)
    return () => { v.removeEventListener('canplay', play); v.removeEventListener('playing', on); v.removeEventListener('pause', off); v.removeEventListener('timeupdate', time); hls?.destroy(); setPlaying(false); if (!hls) { v.removeAttribute('src'); v.load() } }
  }, [armed, item]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (ref.current) ref.current.muted = muted }, [muted, armed])
  // off screen: pause; back on screen: resume unless the visitor paused it
  useEffect(() => {
    const v = ref.current
    if (!armed || !v) return
    if (!inView) v.pause()
    else if (!userPaused.current && v.paused && v.readyState >= 2) v.play().catch(() => {})
  }, [inView, armed])

  const toggle = () => {
    if (!armed) { userPaused.current = false; setArmed(true); return }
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

  return (
    <div className="founder-slide group relative mx-auto" style={{ '--dx': `${enterDx}px`, width: landscape ? 'min(66vw, 320px)' : 'min(50vw, 220px)' }}>
      {/* a soft lime glow behind the frame: present, never overpowering */}
      <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[118%] w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-[46%]" style={{ background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(213,255,64,0.22) 0%, rgba(213,255,64,0.1) 58%, rgba(213,255,64,0) 100%)', filter: 'blur(22px)' }} />
      <div
        className={`relative ${landscape ? 'aspect-video rounded-[2.6%/4.6%] p-[1.4%]' : 'aspect-[9/16] rounded-[12%/6.7%] p-[2.5%]'} ring-1 ring-lime/60`}
        style={{ background: 'linear-gradient(150deg, #a9ac9a 0%, #3a3c33 28%, #17181a 55%, #4a4d40 100%)', boxShadow: '0 0 0 1px rgba(213,255,64,0.7), 0 0 22px 2px rgba(213,255,64,0.3), 0 26px 34px -18px rgba(0,0,0,1), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 0 0 1px rgba(255,255,255,0.1)' }}
      >
        <div className={`relative h-full w-full overflow-hidden ${landscape ? 'rounded-[2%/3.6%]' : 'rounded-[10%/5.6%]'} bg-black`}>
          <img src={stagePoster(item)} alt={captionOf(item)} width={landscape ? 720 : 405} height={landscape ? 405 : 720} loading="eager" decoding="async" draggable="false" className="absolute inset-0 h-full w-full object-cover" />
          {mounted && <video ref={ref} playsInline preload="none" disableRemotePlayback poster={stagePoster(item)} aria-label={captionOf(item)} className={`absolute inset-0 h-full w-full bg-black object-cover transition-opacity duration-300 motion-reduce:transition-none ${health.ready ? 'opacity-100' : 'opacity-0'}`} />}
          {item.views && <ViewsBadge item={item} className="absolute inset-x-0 top-[13%] z-10 mx-auto w-fit scale-[0.72]" />}
          <HeroPlayerControls item={item} playing={playing && !blocked} status={blocked ? 'blocked' : health.status} fullscreen={fullscreen} fsAlways muted={muted} progress={progress} barClass={armed ? '' : 'pointer-events-none opacity-0'} onTogglePlay={toggle} onToggleMute={() => setMuted((m) => { soundOn.current = m; return !m })} onSeek={seek} />
          <span aria-hidden="true" className={`pointer-events-none absolute inset-0 z-10 ${landscape ? 'rounded-[2%/3.6%]' : 'rounded-[10%/5.6%]'} ring-1 ring-inset ring-white/10`} />
        </div>
      </div>
    </div>
  )
}

export default function MobileFounderStage({ items, label, autoPlayOnView = false, landscape = false }) {
  const tr = useTr()
  const rtl = isRtlPage()
  const n = items.length
  const [index, setIndex] = useState(0)
  const [navigated, setNavigated] = useState(false) // the visitor moved on at least once: the selected video starts by itself
  const [dx, setDx] = useState(0)
  const [inView, setInView] = useState(false)
  const [autoStarted, setAutoStarted] = useState(false)
  const autoAllowed = useAutoplayAllowed()
  const soundOn = useRef(false)
  const root = useRef(null)
  const drag = useRef(null)

  const go = useCallback((target, step) => {
    const t = ((target % n) + n) % n
    if (t === index) return
    setDx((step ?? (t > index ? 1 : -1)) * (rtl ? -22 : 22)) // the new frame enters from the side it is reached from
    setNavigated(true)
    setIndex(t)
  }, [n, index, rtl])

  // on screen? (pauses the video when the stage leaves the screen; starts the first one once, when it is reached)
  useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => { if (inView && autoPlayOnView && autoAllowed && !autoStarted && index === 0) setAutoStarted(true) }, [inView, autoPlayOnView, autoAllowed, autoStarted, index])

  const onKeyDown = (e) => {
    const step = stepOfArrow(e.key)
    if (step) { e.preventDefault(); go(index + step, step) }
  }
  // the player's own bar and full-screen button stop their pointer events (HeroPlayerControls), so a drag on the seek bar can never become a swipe; the big play overlay does not, so a swipe may start on it
  const onPointerDown = (e) => { drag.current = e.target.closest('input') ? null : { x: e.clientX, y: e.clientY } }
  const onPointerUp = (e) => {
    const d = drag.current; drag.current = null
    if (!d) return
    const mx = e.clientX - d.x; const my = e.clientY - d.y
    if (Math.abs(mx) > 45 && Math.abs(mx) > 1.5 * Math.abs(my)) { const s = stepOfSwipe(mx); go(index + s, s) }
  }

  const item = items[index]
  // an automatic start: the first video once the stage is reached; any video the visitor moved on to (autoplay is allowed, muted)
  const autoStart = autoAllowed && (navigated || (index === 0 && autoStarted))
  const prevStep = stepOfArrow('ArrowLeft'); const nextStep = stepOfArrow('ArrowRight')
  const showLabel = (a, b) => `${tr('Show video')} ${a} ${tr('of')} ${b}`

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
          <MobilePlayer key={item.id} item={item} landscape={landscape} inView={inView} autoStart={autoStart} soundOn={soundOn} enterDx={dx} />
          {n > 1 && (
            <div dir="ltr" className="pointer-events-none absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 items-center justify-between px-2">
              <button type="button" onClick={() => go(index + prevStep, prevStep)} aria-label={rtl ? tr('Next video') : tr('Previous video')} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-lime/35 bg-black/55 text-ink shadow-[0_0_16px_rgba(213,255,64,0.12)] transition-colors active:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime">
                <Chevron dir="left" />
              </button>
              <button type="button" onClick={() => go(index + nextStep, nextStep)} aria-label={rtl ? tr('Previous video') : tr('Next video')} className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-lime/35 bg-black/55 text-ink shadow-[0_0_16px_rgba(213,255,64,0.12)] transition-colors active:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime">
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
