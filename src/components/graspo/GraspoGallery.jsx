import { useCallback, useEffect, useRef, useState } from 'react'
import { attachHls } from '../../lib/hls.js'
import { streamHls } from '../../lib/streamHost.js'
import { posterImage, posterForSlot } from '../../lib/images.js'
import { trackEvent } from '../../lib/analytics.js'
import { useTr } from '../../i18n/tr.js'
import { currentLocale } from '../../i18n/locale.js'
import { isRtlPage, stepOfArrow, scrollOffset, scrollAlong } from '../../lib/rtl.js'
import { PlayGlyph, useVideoHealth } from '../ugc/creatorVideo.jsx'
import { GRASPO_GALLERY_CATEGORIES, galleryCategory } from '../../content/graspoGallery.js'

/* ─────────────────────────────────────────────
   GRASPO CASE STUDY: "We've created 180 videos for Graspo and counting."  (replaces "What actually ran on the feed." and its three phone mockups, same place, all four languages)

   One heading, four category tabs, ONE carousel. Nothing else: no eyebrow, no introduction, no descriptions under the tabs, no creator badges.
   LOOK. The Creator Showcase's own vocabulary (components/ugc/UgcGallery.jsx, the homepage "Real creators" carousel): large rounded 9:16 poster cards with a lime hairline, a centred circular play control, a native
   horizontal scroller with snap, edge fades, a lime progress bar and two round arrows; four cards across on a laptop, one and a half on a phone.
   DATA. src/content/graspoGallery.js: 18 videos in 4 categories, one inventory for every language (the videos are Arabic-language content; only the interface is translated). Folder order is the order.
   PERFORMANCE. Only the selected category is rendered, so the posters of the other three are never requested on load; each poster is a small responsive WebP with reserved dimensions. Nothing about a video (no
   <video>, no manifest, no segment) is created until a visitor presses play, and then for ONE card at a time: switching tab or starting another card unmounts the previous player and releases its stream.
   ───────────────────────────────────────────── */

const ACCENT = '#d5ff40'
const POSTER_SIZES = '(min-width: 1280px) 290px, (min-width: 1024px) 23vw, (min-width: 768px) 31vw, (min-width: 640px) 42vw, 66vw'
const POSTER_CSS_PX = 290

/* The first category's view counts, written in full for the reader's language: 7,554,467 / 7.554.467 / 7 554 467 (narrow no-break space, U+202F) / ٧٬٥٥٤٬٤٦٧. Grouped by hand so the server render and every browser agree. */
const SEPARATOR = { en: ',', es: '.', fr: '\u202f', ar: '\u066c' }
const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'
export function formatViews(locale, n) {
  const grouped = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, SEPARATOR[locale] ?? ',')
  return locale === 'ar' ? grouped.replace(/\d/g, (d) => ARABIC_INDIC[d]) : grouped
}

function categoryLabel(tr, id) {
  if (id === 'million') return tr('Millions of views')
  if (id === 'quality') return tr('Print quality & expertise')
  if (id === 'team') return tr('Meet the team')
  return tr('Sharjah Book Fair interviews')
}

const Chevron = ({ dir: dirProp }) => {
  const dir = isRtlPage() ? -dirProp : dirProp // the arrow points the way the button scrolls on screen
  return (
    <svg viewBox="0 0 12 12" className="h-4 w-4" fill="none" aria-hidden="true"><path d={dir < 0 ? 'M8 2L4 6l4 4' : 'M4 2l4 4-4 4'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  )
}

/* The only <video> of the gallery. Mounted for one card after its play button is pressed, unmounted (and its source emptied) when another card, another tab or the end of the page takes over. */
function GalleryPlayer({ video, label }) {
  const ref = useRef(null)
  const health = useVideoHealth(ref, video.id, true)
  useEffect(() => {
    const v = ref.current
    if (!v) return undefined
    const play = () => { v.play().catch(() => {}) }
    const stream = attachHls(v, streamHls(video.stream), { fastStart: true, onReady: play }) // hls.js, or the browser's own HLS on iPhone, with the other Stream host as the fallback
    play() // the tap that mounted this element is still the gesture on iPhone (native HLS sets the source synchronously)
    v.addEventListener('canplay', play, { once: true })
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause() }, { threshold: 0.1 }) // pause when scrolled out of view
    io?.observe(v)
    return () => {
      io?.disconnect()
      v.removeEventListener('canplay', play)
      stream.destroy()
      v.pause()
      v.removeAttribute('src')
      v.load() // release the decoder and the connection of the player that is going away
    }
  }, [video.stream])
  const busy = health.status === 'loading' || health.status === 'buffering' || health.status === 'frozen'
  const tr = useTr()
  return (
    <>
      <video
        ref={ref}
        controls
        dir="ltr" /* the browser's own controls (seek bar, volume) keep their normal left-to-right layout on Arabic pages too */
        playsInline
        preload="none"
        poster={posterForSlot(video.poster, POSTER_CSS_PX)}
        aria-label={label}
        className="absolute inset-0 h-full w-full bg-black object-cover"
      />
      {busy && (
        <span role="status" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-2 border-white/25 border-t-lime motion-reduce:animate-none" />
          <span className="sr-only">{tr('Loading video')}</span>
        </span>
      )}
    </>
  )
}

function Card({ video, index, total, categoryName, playing, onPlay }) {
  const tr = useTr()
  const locale = currentLocale()
  const poster = posterImage(video.poster, POSTER_SIZES)
  const label = `${categoryName}, ${index + 1}/${total}`
  return (
    <figure className="group relative aspect-[9/16] overflow-hidden rounded-3xl border border-lime/25 bg-surface-1 shadow-[0_26px_60px_-30px_rgba(0,0,0,0.9),0_0_44px_-26px_rgba(213,255,64,0.5)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-lime/60 hover:shadow-[0_30px_64px_-28px_rgba(0,0,0,0.9),0_0_56px_-18px_rgba(213,255,64,0.55)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      {playing ? (
        <GalleryPlayer video={video} label={label} />
      ) : (
        <button
          type="button"
          onClick={onPlay}
          aria-label={`${tr('Play video:')} ${label}`}
          className="absolute inset-0 cursor-pointer text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lime"
        >
          <img
            src={poster.src}
            srcSet={poster.srcSet}
            sizes={poster.sizes}
            alt=""
            width="540"
            height="960"
            loading="lazy"
            decoding="async"
            draggable="false"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/35" />
          {video.views ? (
            // The exact figure supplied for this video, in full, on the card from the start (no hover, no playback needed). Stacked, so the longest line (Spanish) fits a 320 px phone.
            <span className="absolute inset-x-2 bottom-3 mx-auto flex w-fit max-w-[calc(100%-1rem)] flex-col items-center rounded-2xl border border-lime/70 bg-black/85 px-3.5 py-2 text-center leading-none shadow-[0_8px_24px_-8px_rgba(0,0,0,0.9)]">
              <bdi dir="ltr" className="font-display text-[19px] font-extrabold tabular-nums tracking-tight text-lime sm:text-xl">{formatViews(locale, video.views)}</bdi>
              <span className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white">{tr('views')}</span>
            </span>
          ) : null}
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-lime/60 bg-lime/20 text-ink backdrop-blur transition-transform duration-200 group-hover:scale-110 motion-reduce:transition-none">
            <PlayGlyph />
          </span>
        </button>
      )}
    </figure>
  )
}

export default function GraspoGallery() {
  const tr = useTr()
  const [category, setCategory] = useState(GRASPO_GALLERY_CATEGORIES[0]) // the first category on every fresh load, Arabic included
  const [activeId, setActiveId] = useState(null) // the one card that has a player
  const tabRefs = useRef({})
  const scroller = useRef(null)
  const drag = useRef({ down: false, x: 0, left: 0, moved: false })
  const [dragging, setDragging] = useState(false)
  const [bar, setBar] = useState({ thumb: 100, left: 0, prev: false, next: false })
  const videos = galleryCategory(category)

  const measure = useCallback(() => {
    const el = scroller.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const thumb = Math.min(100, (el.clientWidth / el.scrollWidth) * 100)
    setBar({ thumb, left: max > 0 ? (scrollOffset(el) / max) * (100 - thumb) : 0, prev: scrollOffset(el) > 4, next: scrollOffset(el) < max - 4 })
  }, [])
  useEffect(() => {
    const el = scroller.current
    if (!el) return undefined
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure) }
    measure()
    el.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { el.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [measure, category])

  const select = (id, { focus = false } = {}) => {
    if (id === category) { if (focus) tabRefs.current[id]?.focus({ preventScroll: true }); return }
    setCategory(id)
    setActiveId(null) // the previous category's player is released
    if (scroller.current) scroller.current.scrollLeft = 0 // the new category opens on its first card
    if (focus) tabRefs.current[id]?.focus({ preventScroll: true })
    trackEvent('graspo_gallery_category', { category: id })
  }
  const onTabKey = (e) => {
    const i = GRASPO_GALLERY_CATEGORIES.indexOf(category)
    let next = null
    const step = stepOfArrow(e.key)
    if (step) next = (i + step + GRASPO_GALLERY_CATEGORIES.length) % GRASPO_GALLERY_CATEGORIES.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = GRASPO_GALLERY_CATEGORIES.length - 1
    if (next === null) return
    e.preventDefault()
    select(GRASPO_GALLERY_CATEGORIES[next], { focus: true })
  }

  const by = (dir) => {
    const el = scroller.current
    if (!el) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    scrollAlong(el, dir * el.clientWidth * 0.8, reduce ? 'auto' : 'smooth')
  }
  const onScrollerKey = (e) => {
    const step = stepOfArrow(e.key)
    if (step) { e.preventDefault(); by(step) }
  }
  /* mouse drag (touch and trackpad scroll natively, and vertical page scrolling is never taken over) */
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { down: true, x: e.clientX, left: scroller.current.scrollLeft, moved: false }
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d.down) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) > 6) { d.moved = true; setDragging(true) }
    if (d.moved) scroller.current.scrollLeft = d.left - dx
  }
  const end = () => { drag.current.down = false; setDragging(false) }

  const headingId = 'graspo-gallery-heading'
  return (
    <section id="showcase" aria-labelledby={headingId} className="relative overflow-hidden py-16 md:py-24 scroll-mt-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 h-[420px] w-[900px] rounded-full opacity-[0.05] blur-[120px]"
        style={{ background: ACCENT }}
      />
      <div className="relative mx-auto max-w-7xl px-5 md:px-8">
        <h2 id={headingId} className="mx-auto max-w-3xl text-balance text-center font-display text-[1.9rem] font-bold leading-[1.1] tracking-display text-ink sm:text-4xl md:text-[44px]">
          {tr('We’ve created')}{' '}
          <span className="whitespace-nowrap text-[1.14em] font-extrabold text-lime">{tr('180 videos')}</span>{' '}
          {tr('for Graspo and counting.')}
        </h2>

        <div role="tablist" aria-label={tr('Graspo video categories')} className="mt-8 flex flex-wrap items-center justify-center gap-2 md:mt-10">
          {GRASPO_GALLERY_CATEGORIES.map((id) => {
            const selected = id === category
            return (
              <button
                key={id}
                ref={(el) => { tabRefs.current[id] = el }}
                type="button"
                role="tab"
                id={`graspo-tab-${id}`}
                aria-selected={selected}
                aria-controls="graspo-gallery-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => select(id)}
                onKeyDown={onTabKey}
                className={`min-h-[44px] max-w-full rounded-full px-4 py-2 text-center text-[14px] font-semibold leading-tight transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime motion-reduce:transition-none ${selected ? 'bg-lime text-canvas' : 'border border-hairline bg-surface-2 text-ink-muted hover:text-ink'}`}
              >
                {categoryLabel(tr, id)}
              </button>
            )
          })}
        </div>

        <div id="graspo-gallery-panel" role="tabpanel" aria-labelledby={`graspo-tab-${category}`} className="mt-7 md:mt-9">
          <div className="relative">
            <div
              ref={scroller}
              role="region"
              aria-label={tr('Graspo videos. Scroll sideways to see more.')}
              tabIndex={0}
              onKeyDown={onScrollerKey}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={end}
              onPointerLeave={end}
              onPointerCancel={end}
              onClickCapture={(e) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false } }}
              className={`-mx-5 overflow-x-auto overscroll-x-contain px-5 pb-5 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:mx-0 md:px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime ${dragging ? 'cursor-grabbing select-none snap-none' : 'cursor-grab snap-x snap-mandatory'}`}
            >
              <ul key={category} className="flex gap-4">
                {videos.map((video, i) => (
                  <li key={video.id} className="w-[66%] shrink-0 snap-start sm:w-[42%] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)]">
                    <Card
                      video={video}
                      index={i}
                      total={videos.length}
                      categoryName={categoryLabel(tr, category)}
                      playing={activeId === video.id}
                      onPlay={() => { setActiveId(video.id); trackEvent('graspo_gallery_play', { category, video: video.id }) }}
                    />
                  </li>
                ))}
              </ul>
            </div>
            {/* edge fades hint that there is more to the side */}
            <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 hidden w-10 bg-gradient-to-r from-canvas to-transparent transition-opacity duration-300 md:block ${bar.prev ? 'opacity-100' : 'opacity-0'}`} />
            <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 hidden w-10 bg-gradient-to-l from-canvas to-transparent transition-opacity duration-300 md:block ${bar.next ? 'opacity-100' : 'opacity-0'}`} />
          </div>

          <div className="mt-2 flex items-center gap-4">
            <div aria-hidden="true" className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <span className="absolute inset-y-0 rounded-full bg-lime transition-[left] duration-150 motion-reduce:transition-none" style={isRtlPage() ? { width: `${bar.thumb}%`, right: `${bar.left}%` } : { width: `${bar.thumb}%`, left: `${bar.left}%` }} />
            </div>
            <div className="flex items-center gap-2">
              {[-1, 1].map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => by(dir)}
                  disabled={dir < 0 ? !bar.prev : !bar.next}
                  aria-label={(dir < 0) !== isRtlPage() ? tr('Scroll videos left') : tr('Scroll videos right')}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-lime/40 bg-surface-2 text-lime transition-colors hover:bg-lime hover:text-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-lime disabled:cursor-default disabled:border-hairline disabled:text-ink-muted disabled:hover:bg-surface-2 disabled:hover:text-ink-muted"
                >
                  <Chevron dir={dir} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
