import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useInView } from '../caseStudies/shared/useInView.js'
import { trackEvent } from '../../lib/analytics.js'
import { streamMp4, streamThumbnail, retryOtherHost } from '../../lib/streamHost.js'
import { useFullscreen, FullscreenGlyph } from '../ugc/creatorVideo.jsx'
import Img from '../ui/Img.jsx'
import { mediaTitle } from '../../content/mediaTitles.js'

/* ─────────────────────────────────────────────
   Real creative, not a portfolio grid. The four web-sized clips are played from Cloudflare
   Stream as plain MP4 downloads (src/lib/streamHost.js, uploaded 2026-11-27 as
   SCALE-showcase-<id>.mp4). Until then they pointed at /videos/*.mp4, a folder that is
   git-ignored and was never deployed, so every tile was empty on the live page.

   Only elyon-3.mp4 (13.5MB) and the three graspo-*.mp4 files (2.3–
   6.5MB) are web-sized. adscale-1/2/3.mp4 and elyon-1/2.mp4 are
   442MB–810MB masters — unusable for a paid-traffic page — so the
   Adscale slot below is an honest placeholder rather than a 500MB+
   download. NEEDS FROM YOU: web-optimized re-exports (ideally under
   ~15MB, or a Cloudflare Stream/Mux ID like the homepage hero uses)
   for adscale-1/2/3.mp4 and elyon-1/2.mp4 before they can go live.

   NOTHING DOWNLOADS UNTIL THE VISITOR TAPS PLAY (Nov 2026 mobile fix). The cards used to mount four
   <video src preload="metadata"> elements on load, to use each clip's first frame as its picture; the
   browser pulled about 17 MB of the four MP4 files before anyone pressed anything (measured on the
   page, Slow 4G, 8 s idle) and held four decoders open, which competed with the founder video and with
   scrolling. Each card now shows a small JPEG of the same first frame (a Stream thumbnail, ~40 KB), and
   the <video> is created, with its source, only for the card that is tapped.
───────────────────────────────────────────── */

const posterOf = (src) => { const id = src.split('/')[3]; return streamThumbnail(id, { time: 0, height: 640 }) } // the first frame, as before

/* Each card's `title` is what its play button and its <video> are called ("Play Graspo video: <title>"): the same title the clip has everywhere else (the Graspo gallery, src/content/mediaTitles.js; the three
   Graspo previews are separate MP4 uploads of gallery clips, matched on their first frame and on-screen text: CTP, the digital-press ink droplet, the mistake in a printed book). The Elyon preview is a
   street-interview cut (passers-by smell and react to the fragrance; the brand name appears on screen). The title is not shown on the card, so the layout is unchanged. */
const graspoTitle = (id) => mediaTitle(id, 'en')

const CREATIVES = [
  {
    id: 'elyon-3',
    src: streamMp4('daa9db8b9fbe1f3f2fcc2c8d0c9a9222'),
    title: 'Street Interview: Passers-by React to Elyon Dubai Fragrance',
    client: 'Elyon Dubai',
    category: 'Luxury Fragrance · Paid Social',
    format: 'Street-interview format',
  },
  {
    id: 'graspo-1',
    src: streamMp4('c51fc81e13f188ae8497ab2b3f4723ec'),
    title: graspoTitle('c51fc81e13f188ae8497ab2b3f4723ec'),
    client: 'Graspo',
    category: 'Printing & Manufacturing · Organic',
    format: 'Arabic-first social content',
  },
  {
    id: 'graspo-2',
    src: streamMp4('dd1434e663a4b2e53a5510e161f23d8e'),
    title: graspoTitle('dd1434e663a4b2e53a5510e161f23d8e'),
    client: 'Graspo',
    category: 'Printing & Manufacturing · Organic',
    format: 'Arabic-first social content',
  },
  {
    id: 'graspo-3',
    src: streamMp4('e5bf6b68ff43007124e8dfc817c4c985'),
    title: graspoTitle('e5bf6b68ff43007124e8dfc817c4c985'),
    client: 'Graspo',
    category: 'Printing & Manufacturing · Organic',
    format: 'Arabic-first social content',
  },
]

const PLACEHOLDER = {
  id: 'adscale-placeholder',
  client: 'Adscale',
  category: 'SaaS · Paid Social',
}

export default function ScaleCreativeShowcase() {
  const [ref, visible] = useInView(0.08)

  return (
    <section className="relative py-14 md:py-20">
      <div ref={ref} className="mx-auto max-w-6xl px-5 md:px-8">
        <FadeUp show={visible} delay={0} className="max-w-2xl mx-auto text-center mb-10 md:mb-14">
          <div className="inline-flex items-center gap-2.5 mb-5">
            <span className="h-px w-8 bg-lime" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">The Work</span>
            <span className="h-px w-8 bg-lime" />
          </div>
          <h2 className="text-balance font-display font-bold text-ink tracking-display leading-[1.1] text-3xl md:text-[42px]">
            The work behind the numbers.
          </h2>
        </FadeUp>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory -mx-5 px-5 md:mx-0 md:px-0 md:grid md:grid-cols-5 md:overflow-visible pb-2 md:pb-0">
          {CREATIVES.map((item, i) => (
            <FadeUp key={item.id} show={visible} delay={100 + i * 70} className="shrink-0 w-[62%] xs:w-[52%] sm:w-[38%] md:w-auto snap-start">
              <CreativeCard item={item} />
            </FadeUp>
          ))}
          <FadeUp show={visible} delay={100 + CREATIVES.length * 70} className="shrink-0 w-[62%] xs:w-[52%] sm:w-[38%] md:w-auto snap-start">
            <PlaceholderCard />
          </FadeUp>
        </div>
      </div>
    </section>
  )
}

function CreativeCard({ item }) {
  const [playing, setPlaying] = useState(false)
  // Every play control has its own name: the client and the clip's title (three cards are Graspo, so the client alone would repeat).
  const previewName = `${item.client}: ${item.title}`
  const [muted, setMuted] = useState(true)
  const videoRef = useRef(null)
  const fullscreen = useFullscreen(videoRef, { enabled: playing, ensureStarted: () => { if (!playing) setPlaying(true) } })

  const handlePlay = () => {
    trackEvent('creative_preview_play', { page: 'scale', client: item.client, id: item.id })
    flushSync(() => setPlaying(true)) // the <video> exists as soon as this returns, so play() still runs inside the tap (iPhone needs that)
    videoRef.current?.play().catch(() => {})
  }

  return (
    <div className="group relative aspect-[9/16] w-full overflow-hidden rounded-[22px] border border-hairline bg-black">
      {playing ? (
        <video
          ref={videoRef}
          src={item.src}
          onError={retryOtherHost}
          preload="auto"
          playsInline
          loop
          muted={muted}
          aria-label={previewName}
          className="absolute inset-0 h-full w-full object-cover"
          onClick={() => { videoRef.current?.paused ? videoRef.current.play() : videoRef.current.pause() }}
        />
      ) : (
        <Img
          src={posterOf(item.src)}
          onError={retryOtherHost}
          decorative="poster inside a play button named after the clip (client and the clip's title)"
          width="360"
          height="640"
          loading="lazy"
          decoding="async"
          draggable="false"
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(to top, rgba(10,10,11,0.85) 0%, rgba(10,10,11,0.05) 42%, rgba(10,10,11,0.3) 100%)' }}
      />

      {!playing && (
        <button
          type="button"
          onClick={handlePlay}
          aria-label={`Play ${item.client} video: ${item.title}`}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-black/40 transition-transform duration-300 group-hover:scale-110">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 translate-x-0.5 fill-white">
              <path d="M7 4l14 8-14 8V4z" />
            </svg>
          </span>
        </button>
      )}

      {fullscreen.supported && (
        <button
          type="button"
          onClick={fullscreen.toggle}
          aria-label={fullscreen.active ? 'Exit full screen' : 'Full screen'}
          className={`absolute right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white before:absolute before:-inset-1.5 before:content-[''] ${playing ? 'top-14' : 'top-3'}`}
        >
          <FullscreenGlyph exit={fullscreen.active} className="h-3.5 w-3.5" />
        </button>
      )}

      {playing && (
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Unmute preview' : 'Mute preview'}
          className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white before:absolute before:-inset-1.5 before:content-['']"
        >
          {muted ? (
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none"><path d="M4 7v6h3l5 4V3L7 7H4z" fill="currentColor" /><path d="M14.5 7.5l4 4M18.5 7.5l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          ) : (
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none"><path d="M4 7v6h3l5 4V3L7 7H4z" fill="currentColor" /><path d="M14 8c.8.6 1.3 1.3 1.3 2s-.5 1.4-1.3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          )}
        </button>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-lime">{item.format}</p>
        <p className="mt-1 text-sm font-semibold text-white">{item.client}</p>
        <p className="text-[11px] text-white/60">{item.category}</p>
      </div>
    </div>
  )
}

function PlaceholderCard() {
  return (
    <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[22px] border border-dashed border-hairline-strong bg-surface-1/40 flex flex-col items-center justify-center text-center px-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-hairline text-ink-subtle mb-3">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none"><path d="M4 10h12M10 4v12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
      </span>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">Preview being optimized</p>
      <p className="mt-2 text-sm font-semibold text-ink">{PLACEHOLDER.client}</p>
      <p className="text-[11px] text-ink-muted">{PLACEHOLDER.category}</p>
    </div>
  )
}

function FadeUp({ children, show, delay = 0, className = '' }) {
  return (
    <div
      className={className}
      style={{
        opacity: show ? 1 : 0,
        transform: show ? 'translateY(0)' : 'translateY(18px)',
        transition: `opacity 0.6s cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 0.6s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}
