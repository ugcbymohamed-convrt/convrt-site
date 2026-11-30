import { useState } from 'react'
import { useTr, hrefFor } from '../../i18n/tr.js'
import { currentLocale } from '../../i18n/locale.js'
import { PATHS } from '../../routes.js'
import { trackEvent } from '../../lib/analytics.js'
import { logoImage } from '../../lib/images.js'
import { ELYON_GALLERY } from '../../content/elyonGallery.js'
import { GRASPO_GALLERY } from '../../content/graspoGallery.js'
import GalleryCarousel from '../gallery/GalleryCarousel.jsx'
import { elyonCategoryLabel } from '../elyon/ElyonGallery.jsx'
import { graspoCategoryLabel } from '../graspo/GraspoGallery.jsx'
import { Chevron } from './icons.jsx'
import Img from '../ui/Img.jsx'

/* ─────────────────────────────────────────────
   CREATOR SHOWCASE › "Long-term clients": the selected videos of the two long-term client case studies, grouped by client.

   ONE row per client, each with its own logo, name and a clearly visible "View case study" link to that client's study in the visitor's language (hrefFor(PATHS.caseStudy…): /case-studies/elyon, /es|/fr|/ar/…).
   • Elyon Dubai: the 15 selected paid ads of its case-study gallery, in category and clip order (src/content/elyonGallery.js).
   • Graspo: the 18 selected case-study videos, in the gallery's category order (src/content/graspoGallery.js), with the exact view counts the case study already carries.
   The records, Stream ids and posters are the SAME ones that power the two case-study galleries: nothing is copied. The footage keeps its own spoken language in every locale; only the interface is translated.
   Rendered only while this filter is selected, so the posters and players of both rows never exist on the ordinary Showcase; ONE player at a time across both rows (the parent holds the active id) and leaving the filter,
   or the page, unmounts it and releases its stream. No video element, manifest or segment exists before a visitor presses play.
   ───────────────────────────────────────────── */

const NAMES = { elyon: { en: 'Elyon Dubai', ar: 'إيليون دبي' }, graspo: { en: 'Graspo', ar: 'غراسبو' } } // Arabic visible text writes the client names in Arabic (docs/elyon-localization.md); logos and URLs keep the Latin names
const GROUPS = [
  { id: 'elyon', logo: ['/clients/elyon.png', 40], path: PATHS.caseStudyElyon, videos: ELYON_GALLERY, categoryLabel: elyonCategoryLabel, region: 'Elyon Dubai paid ads. Scroll sideways to see more.' },
  { id: 'graspo', logo: ['/clients/graspo.png', 36], path: PATHS.caseStudyGraspo, videos: GRASPO_GALLERY, categoryLabel: graspoCategoryLabel, region: 'Graspo videos. Scroll sideways to see more.' },
]

function ClientGroup({ group, activeId, onPlay }) {
  const tr = useTr()
  const locale = currentLocale()
  const name = NAMES[group.id][locale === 'ar' ? 'ar' : 'en']
  const logo = logoImage(group.logo[0], group.logo[1])
  const headingId = `clients-${group.id}-heading`
  // "Millions of views, 1/4": the card's accessible name carries its category and its place inside it
  const labelOf = (video) => {
    const inCategory = group.videos.filter((v) => v.category === video.category)
    return `${name} · ${group.categoryLabel(tr, video.category)}, ${inCategory.indexOf(video) + 1}/${inCategory.length}`
  }
  return (
    <section aria-labelledby={headingId} className="rounded-[28px] border border-hairline bg-surface-1/50 px-5 pb-4 pt-6 md:px-8 md:pt-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <Img src={logo.src} srcSet={logo.srcSet} width={logo.width} height={logo.height} decorative="client logo beside the heading that already reads the client name" className="h-7 w-auto shrink-0 object-contain sm:h-9 md:h-10" style={{ maxWidth: 140 }} />
          <h3 id={headingId} className="min-w-0 text-balance font-display text-2xl font-bold leading-tight tracking-display text-ink md:text-3xl">{name}</h3>
        </div>
        <a
          href={hrefFor(group.path)}
          onClick={() => trackEvent('showcase_client_case_study_click', { client: group.id })}
          aria-label={`${tr('View case study')}: ${name}`}
          className="group inline-flex min-h-[46px] items-center justify-center gap-2 self-start rounded-full border border-lime bg-lime px-5 text-[15px] font-bold text-canvas transition-colors hover:bg-transparent hover:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none sm:self-auto"
        >
          {tr('View case study')}
          <Chevron className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </a>
      </header>
      <div className="mt-5 md:mt-6">
        <GalleryCarousel
          videos={group.videos}
          resetKey={group.id}
          regionLabel={tr(group.region)}
          activeId={activeId}
          labelOf={labelOf}
          onPlay={(video) => { onPlay(video.id); trackEvent('showcase_client_play', { client: group.id, video: video.id }) }}
        />
      </div>
    </section>
  )
}

export default function LongTermClients() {
  const [activeId, setActiveId] = useState(null) // ONE player across both rows
  return (
    <div className="mt-6 flex flex-col gap-6 md:mt-8 md:gap-8">
      {GROUPS.map((g) => <ClientGroup key={g.id} group={g} activeId={activeId} onPlay={setActiveId} />)}
    </div>
  )
}
