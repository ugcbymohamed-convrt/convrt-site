import { useState, useRef, useEffect, useCallback } from 'react'
import { attachHls } from '../lib/hls.js'
import { GRASPO_FOLLOWING } from '../lib/siteStats.js'
import { useTr, hrefFor } from '../i18n/tr.js'
import { currentLocale } from '../i18n/locale.js'
import { primaryAction } from '../i18n/cta.js'
import { esCaseCopy } from '../i18n/es/cases.js'
import { arCaseCopy } from '../i18n/ar/cases.js'
import { frCaseCopy } from '../i18n/fr/cases.js'
import { selectShowcase } from '../content/portfolio.js'
import { streamPoster } from '../content/posterFrames.js'
import { streamHls } from '../lib/streamHost.js'
import { useVideoHealth, useFullscreen, FullscreenGlyph } from './ugc/creatorVideo.jsx'
import Img from './ui/Img.jsx'

/* ─────────────────────────────────────────────
   SECTION 3 — CASE STUDIES / CREATIVE SHOWCASE
   Videos hosted on YouTube (Shorts)
───────────────────────────────────────────── */
/* A panel's three phones. The videos live in src/content/portfolio.js: tag a video with `showcase: '<panel id>'` there (and keep it approved)
   to show it in a panel; the first three are used, in file order. A panel with fewer than three is left out rather than shown broken. */
const panelVideos = (id) => selectShowcase(id).slice(0, 3).map((v) => (v.source.mp4 ? { mp4: v.source.mp4, poster: v.poster } : { id: v.source.cloudflareId, poster: v.poster }))

const ALL_CASES = [
  {
    id: 'adscale',
    tab: 'SaaS',
    logo: { src: '/clients/adscale.png', alt: 'Adscale', w: 531, h: 149 },
    title: "Long-form creatives\nthat can't be skipped.",
    body: 'If you think long creatives are not a thing, check these out. These are not just creatives, they build trust, they scream confidence, and they show "we know what we\'re doing". Aesthetic transitions, catchy visuals and a delivery so engaging that it makes it almost impossible to skip.',
    videos: panelVideos('adscale'),
    accentColor: '#3b82f6',
  },
  {
    id: 'elyon',
    tab: 'E-commerce',
    logo: { src: '/clients/elyon.png', alt: 'Elyon Dubai', w: 600, h: 226 },
    title: '100+ creatives tested.\nMultiple winners found.',
    body: "We have created over 100 pieces of content with Elyon Dubai. Since their launch back in 2025, we have tested multiple concepts & variations. So far, we've already found many formats that are killing it for Elyon. When the product is of quality, it's so much easier to make genuine content that resonates with people.",
    videos: panelVideos('elyon'),
    accentColor: '#f59e0b',
  },
  {
    id: 'graspo',
    tab: 'Printing',
    logo: { src: '/clients/graspo.png', alt: 'Graspo', w: 619, h: 279, height: 62 },
    title: '6 million views.\nIn less than 2 months.',
    body: `We have generated over 6 million views for Graspo in less than 2 months. And yes, it took 6 months of content testing beforehand to figure out what really clicks and what doesn't. Today, Graspo has ${GRASPO_FOLLOWING.combined} followers: ${GRASPO_FOLLOWING.facebook} on Facebook, ${GRASPO_FOLLOWING.instagram} on Instagram and ${GRASPO_FOLLOWING.tiktok} on TikTok.`,
    videos: panelVideos('graspo'),
    accentColor: '#10b981',
  },
]
const CASES = ALL_CASES.filter((c) => c.videos.length === 3)

/* A video entry is either a Cloudflare Stream id (string) or an object:
   { id, poster? }  – Cloudflare Stream (HLS) with an optional custom poster
   { mp4, poster }  – self-hosted MP4 (no HLS), for clips not uploaded to Stream */
const cfPoster = (id) => streamPoster(id, { height: 600 })
function videoSource(v) {
  if (typeof v === 'string') return { id: v, mp4: null, poster: cfPoster(v) }
  return { id: v.id ?? null, mp4: v.mp4 ?? null, poster: v.poster ?? cfPoster(v.id) }
}

const CASE_COPY = { es: esCaseCopy, fr: frCaseCopy, ar: arCaseCopy }

/* ─────────────────────────────────────────────
   Main section
───────────────────────────────────────────── */
export default function CaseStudies() {
  const tr = useTr()
  const locale = currentLocale()
  const action = primaryAction(locale)
  const [activeId, setActiveId] = useState(CASES[0]?.id)
  const base = CASES.find((c) => c.id === activeId)
  if (!base) return null
  // Translated pages: the same cases (same videos, same figures), with the language's own tab/title/body (src/i18n/es/cases.js, src/i18n/fr/cases.js).
  const localize = (c) => (CASE_COPY[locale] ? { ...c, ...CASE_COPY[locale](c.id, GRASPO_FOLLOWING) } : c)
  const active = localize(base)

  return (
    <section id="showcase" tabIndex={-1} className="relative overflow-hidden py-14 md:py-20 scroll-mt-[72px] md:scroll-mt-24 focus:outline-none">
      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[400px] w-[800px] rounded-full opacity-[0.04] blur-[100px] bg-lime"
      />

      <div className="mx-auto max-w-7xl px-5 md:px-8">

        {/* ── Section heading — centered, prominent ── */}
        <div className="mb-8 md:mb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-hairline bg-surface-1/60 px-4 py-1.5 mb-5 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse" />
            <span className="text-xs font-medium uppercase tracking-[0.18em] text-ink-muted">
              {tr('Case Studies')}
            </span>
          </div>

          <h2 className="font-display font-bold text-ink tracking-display leading-[1.02] text-5xl md:text-6xl lg:text-[72px]">
            {tr('Work that speaks')}
            <br />
            <span className="text-lime">{tr('for itself.')}</span>
          </h2>

          <p className="mt-5 text-base text-ink-muted max-w-md mx-auto leading-relaxed">
            {tr('Real brands, real budgets — three case studies from clients who trusted us with their creative.')}
          </p>
        </div>

        {/* ── Tab strip — centered ── */}
        <div
          className="flex justify-center gap-2 overflow-x-auto pb-1 mb-10 md:mb-14"
          style={{ scrollbarWidth: 'none' }}
        >
          {CASES.map((c) => {
            const isActive = c.id === activeId
            return (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={[
                  'shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-300',
                  isActive
                    ? 'bg-lime text-canvas shadow-[0_0_22px_rgba(213,255,64,0.4)] scale-[1.04]'
                    : 'bg-surface-1 text-ink-muted border border-hairline hover:border-hairline-strong hover:text-ink hover:scale-[1.02]',
                ].join(' ')}
              >
                {localize(c).tab}
              </button>
            )
          })}
        </div>

        {/* ── Main panel — re-keyed on tab switch so animations re-fire ── */}
        <div
          key={activeId}
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center"
        >
          {/* LEFT — staggered text block */}
          <div className="lg:col-span-5 flex flex-col gap-7 items-center lg:items-start text-center lg:text-left">

            {/* Brand logo */}
            <div className="cs-fade-up" style={{ animationDelay: '0ms' }}>
              <Img
                src={active.logo.src}
                alt={active.logo.alt}
                style={{
                  height: `${active.logo.height ?? 44}px`,
                  width: 'auto',
                  maxWidth: '200px',
                  filter: 'brightness(0) invert(1)',
                  objectFit: 'contain',
                  objectPosition: 'center',
                }}
                draggable="false"
              />
            </div>

            {/* Hairline divider */}
            <div className="cs-fade-up h-px bg-hairline w-12" style={{ animationDelay: '30ms' }} />

            {/* Title */}
            <h3
              className="cs-fade-up font-display font-bold text-ink tracking-display leading-[1.08] text-[clamp(1.85rem,3vw,2.6rem)] whitespace-pre-line text-center lg:text-left"
              style={{ animationDelay: '60ms' }}
            >
              {active.title}
            </h3>

            {/* Body */}
            <p
              className="cs-fade-up text-[15px] text-ink-muted leading-[1.75] text-center lg:text-left"
              style={{ animationDelay: '120ms' }}
            >
              {active.body}
            </p>

            {/* CTA */}
            <a
              href={action.href}
              {...(action.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="cs-fade-up cta-gradient mt-1 inline-flex w-fit items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-canvas"
              style={{ animationDelay: '190ms' }}
            >
              {tr('Get creatives like these')}
              <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none">
                <path d="M3 9L9 3M9 3H4M9 3V8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>

            {/* Always-present, crawlable links to the dedicated case-study pages (previously shown only while Graspo/Elyon was selected). */}
            <p
              className="cs-fade-up text-xs text-ink-subtle"
              style={{ animationDelay: '220ms' }}
            >
              {tr('Read the full case studies:')}{' '}
              {/* Spanish has its own case-study pages (/es/case-studies/…): hrefFor() points there; other languages without a translation would get the English page. */}
              <a href={hrefFor('/case-studies/graspo')} className="hover:text-lime underline underline-offset-2 transition-colors">Graspo</a>
              {' · '}
              <a href={hrefFor('/case-studies/elyon')} className="hover:text-lime underline underline-offset-2 transition-colors">Elyon Dubai</a>
            </p>
          </div>

          {/* RIGHT — 3D phone carousel */}
          <div className="lg:col-span-7">
            <PhoneCarousel
              videos={active.videos}
              brandId={activeId}
              accentColor={active.accentColor}
            />
          </div>
        </div>

        {/* ── Nav dots ── */}
        <div className="flex justify-center gap-2.5 mt-12">
          {CASES.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              aria-label={`${tr('View')} ${localize(c).tab}`}
              className={[
                'h-1.5 rounded-full transition-all duration-500',
                c.id === activeId ? 'w-6 bg-lime' : 'w-1.5 bg-surface-3 hover:bg-ink-subtle',
              ].join(' ')}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─────────────────────────────────────────────
   PhoneCarousel
   — order = [leftVideoIdx, centerVideoIdx, rightVideoIdx]
   — clicking a side phone rotates it to center
───────────────────────────────────────────── */
function PhoneCarousel({ videos, brandId, accentColor }) {
  const [order, setOrder] = useState([1, 0, 2])
  const [hoveredPos, setHoveredPos] = useState(null)
  const videoRefs = useRef([null, null, null])
  const [phoneOffset, setPhoneOffset] = useState(158)

  const stableVideoRefs = useRef([
    (el) => { videoRefs.current[0] = el },
    (el) => { videoRefs.current[1] = el },
    (el) => { videoRefs.current[2] = el },
  ])

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth
      setPhoneOffset(w < 640 ? 105 : w < 1024 ? 148 : 185)
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    setOrder([1, 0, 2])
    setHoveredPos(null)
  }, [brandId])

  /* Drive playback: center plays, sides pause */
  useEffect(() => {
    const centerIdx = order[1]
    videoRefs.current.forEach((ref, i) => {
      if (!ref) return
      if (i === centerIdx) { ref.currentTime = 0; ref.play().catch(() => {}) }
      else ref.pause()
    })
  }, [order, brandId])

  function clickPosition(pos) {
    if (pos === 0) setOrder(([l, c, r]) => [r, l, c])
    else if (pos === 2) setOrder(([l, c, r]) => [c, r, l])
    setHoveredPos(null)
  }

  return (
    <div className="relative w-full select-none" style={{ height: '700px', perspective: '1400px', perspectiveOrigin: '50% 50%' }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(ellipse 75% 55% at 50% 58%, ${accentColor}1c 0%, transparent 68%)`, transition: 'background 0.9s ease' }} />
      {[0, 1, 2].map((videoIdx) => {
        const pos = order.indexOf(videoIdx)
        return (
          <PhoneUnit
            key={videoIdx}
            video={videos[videoIdx]}
            pos={pos}
            phoneOffset={phoneOffset}
            isHovered={hoveredPos === pos && pos !== 1}
            onClick={() => pos !== 1 && clickPosition(pos)}
            onHover={() => pos !== 1 && setHoveredPos(pos)}
            onHoverEnd={() => setHoveredPos(null)}
            videoRef={stableVideoRefs.current[videoIdx]}
          />
        )
      })}
    </div>
  )
}

/* ─────────────────────────────────────────────
   PhoneUnit
   — pos 0 = left, 1 = center, 2 = right
   — Phone frame matches Hero section exactly:
     outer bezel (#0a0a0a, thick padding, large radius)
     inner screen (overflow-hidden, inner radius)
     large Dynamic Island pill
     multi-layer shadow + glass-edge rings
───────────────────────────────────────────── */

/* Phone frame constants — mirror Hero's PhoneMockup */
const PHONE_W      = 280   /* matches Hero's lg:w-[280px] center phone */
const OUTER_RADIUS = 48    /* matches Hero's rounded-[48px] */
const INNER_RADIUS = 38    /* matches Hero's rounded-[38px] */
const BEZEL        = 12    /* matches Hero's md:p-[12px] */
const DI_H         = 28    /* matches Hero's md:h-[28px] */
const DI_W         = 110   /* matches Hero's md:w-[110px] */

function PhoneUnit({ video, pos, phoneOffset, isHovered, onClick, onHover, onHoverEnd, videoRef }) {
  const tr = useTr()
  const isCenter = pos === 1
  const isLeft   = pos === 0
  const { id: videoId, mp4, poster } = videoSource(video)

  const SCALE_SIDE = 0.78, SCALE_SIDE_HOVER = 0.86, ROT_Y = 20, ROT_Y_HOVER = 11

  let transform
  if (isCenter) transform = 'translate(-50%, -50%) scale(1) rotateY(0deg)'
  else if (isLeft) { const s = isHovered ? SCALE_SIDE_HOVER : SCALE_SIDE; const r = isHovered ? ROT_Y_HOVER : ROT_Y; transform = `translate(calc(-50% - ${phoneOffset}px), -50%) scale(${s}) rotateY(${r}deg)` }
  else { const s = isHovered ? SCALE_SIDE_HOVER : SCALE_SIDE; const r = isHovered ? ROT_Y_HOVER : ROT_Y; transform = `translate(calc(-50% + ${phoneOffset}px), -50%) scale(${s}) rotateY(-${r}deg)` }

  const zIndex = isCenter ? 20 : 10
  const isMobile = phoneOffset === 105   /* 105 = xs breakpoint, 148 = sm–md, 185 = lg+ */
  const opacity    = isCenter ? 1 : isHovered ? 0.90 : (isMobile ? 0.85 : 0.62)
  const brightness = isCenter ? 1 : isHovered ? 0.88 : (isMobile ? 0.88 : 0.65)

  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const internalRef = useRef(null)
  const wrapRef = useRef(null)
  const streamRef = useRef(null)
  const isCenterRef = useRef(isCenter)
  isCenterRef.current = isCenter
  const [near, setNear] = useState(false)
  const health = useVideoHealth(internalRef, videoId || mp4, isCenter) // frames, not the audio clock, decide "playing" (src/lib/playback.js)
  const fullscreen = useFullscreen(internalRef, { enabled: isCenter })
  const busy = isCenter && playing && (health.status === 'loading' || health.status === 'buffering' || health.status === 'frozen')

  /* Start nothing until the carousel is within ~one screen of the viewport. */
  useEffect(() => {
    const el = wrapRef.current
    if (!el || typeof IntersectionObserver === 'undefined') { setNear(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const combinedRef = useCallback((el) => {
    internalRef.current = el
    if (typeof videoRef === 'function') videoRef(el)
  }, [videoRef])

  /* HLS setup — only once near the viewport. The centre phone loads and plays; the two
     side phones stay on their poster (no segment downloads) until one is rotated to centre. */
  useEffect(() => {
    if (!near || mp4) return
    const el = internalRef.current
    if (!el) return
    const src = streamHls(videoId)
    const stream = attachHls(el, src, {
      autoStartLoad: isCenterRef.current,
      onReady: () => { if (isCenterRef.current) el.play().catch(() => {}) },
    })
    streamRef.current = stream
    return () => { stream.destroy(); streamRef.current = null }
  }, [videoId, mp4, near])

  useEffect(() => { if (isCenter) streamRef.current?.startLoad() }, [isCenter, near])

  /* Self-hosted MP4: like the HLS phones, nothing downloads until it reaches the centre. */
  useEffect(() => {
    if (!mp4 || !near || !isCenter) return
    const el = internalRef.current
    if (!el) return
    if (!el.getAttribute('src')) el.src = mp4
    el.play().catch(() => {})
  }, [mp4, near, isCenter])

  useEffect(() => { const el = internalRef.current; if (el) el.muted = muted }, [muted])

  useEffect(() => {
    const el = internalRef.current
    if (!el) return
    const onTime  = () => setProgress(el.currentTime)
    const onMeta  = () => setDuration(el.duration || 0)
    const onPlay  = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onReady = () => setLoaded(true)
    el.addEventListener('timeupdate', onTime)
    el.addEventListener('loadedmetadata', onMeta)
    el.addEventListener('play', onPlay)
    el.addEventListener('pause', onPause)
    el.addEventListener('canplay', onReady)
    return () => {
      el.removeEventListener('timeupdate', onTime)
      el.removeEventListener('loadedmetadata', onMeta)
      el.removeEventListener('play', onPlay)
      el.removeEventListener('pause', onPause)
      el.removeEventListener('canplay', onReady)
    }
  }, [])

  const togglePlay = useCallback(() => { const el = internalRef.current; if (!el) return; el.paused ? el.play().catch(() => {}) : el.pause() }, [])
  const toggleMute = useCallback((e) => { e.stopPropagation(); setMuted(m => !m) }, [])
  const seek = useCallback((e) => {
    e.stopPropagation()
    const el = internalRef.current
    if (!el || !duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    el.currentTime = ((e.clientX - rect.left) / rect.width) * duration
  }, [duration])

  const pct = duration > 0 ? (progress / duration) * 100 : 0

  return (
    <div ref={wrapRef} className="absolute" style={{ left: '50%', top: '50%', width: `${PHONE_W}px`, transform, zIndex, opacity, filter: `brightness(${brightness})`, transition: 'transform 0.65s cubic-bezier(0.34, 1.18, 0.64, 1), opacity 0.5s ease, filter 0.5s ease', cursor: isCenter ? 'default' : 'pointer', willChange: 'transform, opacity' }}
      onClick={onClick} onMouseEnter={onHover} onMouseLeave={onHoverEnd}>
      <div className={isCenter ? 'phone-float' : undefined} style={{ width: '100%' }}>
        <div style={{ position: 'relative', width: '100%', aspectRatio: '9 / 19.5', borderRadius: `${OUTER_RADIUS}px`, background: '#0a0a0a', padding: `${BEZEL}px`, boxShadow: isCenter ? `0 40px 100px -20px rgba(0,0,0,0.80), inset 0 0 0 1px rgba(255,255,255,0.07), 0 0 0 1px rgba(255,255,255,0.05)` : `0 24px 60px -15px rgba(0,0,0,0.65), inset 0 0 0 1px rgba(255,255,255,0.05)` }}>
          <div aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: `${OUTER_RADIUS}px`, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.05)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', height: '100%', width: '100%', overflow: 'hidden', borderRadius: `${INNER_RADIUS}px`, background: '#000' }}>

            <video ref={combinedRef} className="absolute inset-0 w-full h-full object-cover"
              poster={poster}
              loop muted playsInline preload={mp4 ? 'none' : 'auto'}
              onClick={isCenter ? togglePlay : undefined} style={{ cursor: isCenter ? 'pointer' : 'default' }} />

            {!loaded && isCenter && <div className="absolute inset-0 animate-pulse" style={{ background: '#111114', borderRadius: `${INNER_RADIUS}px` }} />}

            <div aria-hidden="true" style={{ position: 'absolute', top: '8px', left: '50%', transform: 'translateX(-50%)', zIndex: 20, height: `${DI_H}px`, width: `${DI_W}px`, borderRadius: '9999px', background: '#000' }} />

            {isCenter && (
              <>
                <button onClick={toggleMute} aria-label={muted ? tr('Unmute') : tr('Mute')}
                  className="absolute top-14 right-3 z-30 h-9 w-9 before:absolute before:-inset-1 before:content-[''] rounded-full flex items-center justify-center bg-black/65 text-white transition-colors hover:bg-black/80 active:scale-95">
                  {muted
                    ? <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none"><path d="M4 7v6h3l5 4V3L7 7H4z" fill="currentColor" /><path d="M14.5 7.5l4 4M18.5 7.5l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                    : <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none"><path d="M4 7v6h3l5 4V3L7 7H4z" fill="currentColor" /><path d="M14 8c.8.6 1.3 1.3 1.3 2s-.5 1.4-1.3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><path d="M16.6 5.6c1.7 1.2 2.6 2.7 2.6 4.4s-.9 3.2-2.6 4.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>}
                </button>
                {fullscreen.supported && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); fullscreen.toggle() }} aria-label={fullscreen.active ? tr('Exit full screen') : tr('Full screen')}
                    className="absolute top-[6.25rem] right-3 z-30 h-9 w-9 before:absolute before:-inset-1 before:content-[''] rounded-full flex items-center justify-center bg-black/65 text-white transition-colors hover:bg-black/80 active:scale-95">
                    <FullscreenGlyph exit={fullscreen.active} />
                  </button>
                )}
                {busy && (
                  <span role="status" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                    <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-lime motion-reduce:animate-none" />
                    <span className="sr-only">{tr('Loading video')}</span>
                  </span>
                )}
                <button onClick={togglePlay} aria-label={playing ? tr('Pause') : tr('Play')}
                  className={`absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-200 ${playing ? 'opacity-0 hover:opacity-100' : 'opacity-100'}`}>
                  <span className="h-14 w-14 rounded-full bg-black/60 text-white flex items-center justify-center shadow-[0_4px_20px_rgba(0,0,0,0.5)] transition-transform duration-150 hover:scale-110">
                    {playing
                      ? <svg viewBox="0 0 16 16" className="h-5 w-5" fill="currentColor"><rect x="4" y="3" width="3" height="10" rx="1" /><rect x="9" y="3" width="3" height="10" rx="1" /></svg>
                      : <svg viewBox="0 0 16 16" className="h-5 w-5 ml-0.5" fill="currentColor"><path d="M4 3l9 5-9 5V3z" /></svg>}
                  </span>
                </button>
                <div className="absolute inset-x-3 bottom-5 z-30">
                  <div className="flex items-center gap-2.5 rounded-full bg-black/65 pl-1.5 pr-3 py-1.5">
                    <button type="button" onClick={togglePlay} className="h-8 w-8 shrink-0 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors active:scale-95">
                      {playing ? <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><rect x="4" y="3" width="3" height="10" rx="1" /><rect x="9" y="3" width="3" height="10" rx="1" /></svg> : <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 ml-0.5" fill="currentColor"><path d="M4 3l9 5-9 5V3z" /></svg>}
                    </button>
                    <div className="group relative flex-1 h-1 cursor-pointer rounded-full bg-white/20 transition-[height] duration-150 hover:h-1.5" onClick={seek} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
                      <div className="absolute left-0 top-0 h-full rounded-full bg-white" style={{ width: `${pct}%`, transition: 'width 0.1s linear' }} />
                      <div className="absolute -top-1 h-3 w-3 -translate-x-1/2 rounded-full bg-white shadow opacity-0 transition-opacity group-hover:opacity-100" style={{ left: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              </>
            )}

            {!isCenter && (
              <div className="absolute inset-0 z-20 flex items-center justify-center" style={{ opacity: isHovered ? 1 : 0, transition: 'opacity 0.22s ease' }}>
                <div className="h-12 w-12 rounded-full bg-black/70 backdrop-blur-sm border border-white/15 flex items-center justify-center shadow-[0_4px_16px_rgba(0,0,0,0.5)]">
                  {isLeft
                    ? <svg viewBox="0 0 12 12" className="h-4 w-4 text-white" fill="none"><path d="M9 6H3M3 6L5.5 3.5M3 6l2.5 2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    : <svg viewBox="0 0 12 12" className="h-4 w-4 text-white" fill="none"><path d="M3 6h6M9 6L6.5 3.5M9 6l-2.5 2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                </div>
              </div>
            )}

            <div aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: `${INNER_RADIUS}px`, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.10)', pointerEvents: 'none', zIndex: 10 }} />
          </div>
        </div>
      </div>
    </div>
  )
}
