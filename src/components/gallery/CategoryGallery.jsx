import { useRef, useState } from 'react'
import { useTr } from '../../i18n/tr.js'
import { stepOfArrow } from '../../lib/rtl.js'
import { trackEvent } from '../../lib/analytics.js'
import GalleryCarousel from './GalleryCarousel.jsx'

/* ─────────────────────────────────────────────
   A CASE-STUDY VIDEO GALLERY: one heading, ONE row of category tabs, ONE carousel. Nothing else: no eyebrow, no introduction, no descriptions under the tabs, no creator badges.
   Used by the Graspo case study (GraspoGallery.jsx) and the Elyon Dubai case study (ElyonGallery.jsx): the same tabs, carousel, player and rules, so a fix lands in both.

   • `categories` are the ids in tab order; the FIRST is selected on every fresh load, in every language (Arabic included).
   • Only the selected category is rendered, so the posters of the other categories are never requested on load; selecting a tab swaps the cards in the same carousel, returns it to its first card, keeps the
     page's scroll position (no navigation, no focus jump) and releases the previous category's player.
   • Tabs follow the WAI-ARIA tabs pattern (roving tabindex, arrows / Home / End, RTL-aware through stepOfArrow).
   ───────────────────────────────────────────── */

const ACCENT = '#d5ff40'

export default function CategoryGallery({ slug, categories, videosOf, labelOf, heading, tablistLabel, regionLabel, headingId = `${slug}-gallery-heading`, sectionId = 'showcase', eventPrefix = slug, accent = null }) {
  /* `accent` { hex, rgb: 'r g b' } re-colours the section (the Elyon case study's champagne gold); without it the gallery is the sitewide lime. The rgb channels are the --ga variable the lime classes read (var(--ga,213 255 64)). */
  const tone = accent || { hex: ACCENT, rgb: '213 255 64' }
  const tr = useTr()
  const [category, setCategory] = useState(categories[0])
  const [activeId, setActiveId] = useState(null) // the one card that has a player
  const tabRefs = useRef({})
  const videos = videosOf(category)

  const select = (id, { focus = false } = {}) => {
    if (id === category) { if (focus) tabRefs.current[id]?.focus({ preventScroll: true }); return }
    setCategory(id)
    setActiveId(null) // the previous category's player is released
    if (focus) tabRefs.current[id]?.focus({ preventScroll: true })
    trackEvent(`${eventPrefix}_gallery_category`, { category: id })
  }
  const onTabKey = (e) => {
    const i = categories.indexOf(category)
    let next = null
    const step = stepOfArrow(e.key)
    if (step) next = (i + step + categories.length) % categories.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = categories.length - 1
    if (next === null) return
    e.preventDefault()
    select(categories[next], { focus: true })
  }

  return (
    <section id={sectionId} aria-labelledby={headingId} className="relative overflow-hidden scroll-mt-20 py-16 md:scroll-mt-24 md:py-24" style={accent ? { '--ga': accent.rgb } : undefined}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 h-[420px] w-[900px] rounded-full opacity-[0.05] blur-[120px]"
        style={{ background: tone.hex }}
      />
      <div className="relative mx-auto max-w-7xl px-5 md:px-8">
        <h2 id={headingId} className="mx-auto max-w-3xl text-balance text-center font-display text-[1.9rem] font-bold leading-[1.1] tracking-display text-ink sm:text-4xl md:text-[44px]">
          {heading}
        </h2>

        <div role="tablist" aria-label={tablistLabel} className="mx-auto mt-8 grid max-w-[26rem] grid-cols-2 gap-2 md:mt-10 sm:max-w-xl lg:flex lg:max-w-none lg:flex-wrap lg:items-center lg:justify-center">
          {categories.map((id) => {
            const selected = id === category
            return (
              <button
                key={id}
                ref={(el) => { tabRefs.current[id] = el }}
                type="button"
                role="tab"
                id={`${slug}-tab-${id}`}
                aria-selected={selected}
                aria-controls={`${slug}-gallery-panel`}
                tabIndex={selected ? 0 : -1}
                onClick={() => select(id)}
                onKeyDown={onTabKey}
                className={`flex min-h-[44px] max-w-full items-center justify-center rounded-full px-2.5 py-2 text-center text-[13px] font-semibold leading-tight lg:px-4 lg:text-[14px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--ga,213_255_64)/1)] motion-reduce:transition-none ${selected ? 'bg-[rgb(var(--ga,213_255_64)/1)] text-canvas' : 'border border-hairline bg-surface-2 text-ink-muted hover:text-ink'}`}
              >
                {labelOf(tr, id)}
              </button>
            )
          })}
        </div>

        <div id={`${slug}-gallery-panel`} role="tabpanel" aria-labelledby={`${slug}-tab-${category}`} className="mt-7 md:mt-9">
          <GalleryCarousel
            videos={videos}
            resetKey={category}
            regionLabel={regionLabel}
            activeId={activeId}
            labelOf={(video, i, total) => `${labelOf(tr, category)}, ${i + 1}/${total}`}
            onPlay={(video) => { setActiveId(video.id); trackEvent(`${eventPrefix}_gallery_play`, { category, video: video.id }) }}
          />
        </div>
      </div>
    </section>
  )
}
