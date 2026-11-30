import { useTr } from '../../i18n/tr.js'
import { ELYON_GALLERY_CATEGORIES, elyonCategory } from '../../content/elyonGallery.js'
import { ACCENT } from './theme.js'
import CategoryGallery from '../gallery/CategoryGallery.jsx'

/* ─────────────────────────────────────────────
   ELYON DUBAI CASE STUDY: "We've produced 160+ creatives for Elyon Dubai."  (replaces "What actually ran on paid social." and its three phone mockups, same section: #elyon-videos, the hero's secondary CTA target)

   One heading, four category tabs, ONE carousel (src/components/gallery/CategoryGallery.jsx, shared with the Graspo gallery and the Showcase's client rows). No eyebrow, no introduction, no category descriptions, no creator badges,
   no per-ad result badge (no approved evidence identifies a result with any of these clips).
   THE FIGURE. "160+ creatives" is the partnership total: `ELYON_METRICS[0]` in src/caseStudies/data.js ("160+" / "Creatives Produced", footnoted on the metric card as every batch, format and follow-up variation since
   launch, from the client-shared Meta Ads Manager results and the internal production tracker). The 15 gallery videos are SELECTED EXAMPLES of it, never the total, and the heading never says "videos", "tested" or "and counting".
   DATA. src/content/elyonGallery.js. The Social & Lifestyle category is first and selected on every fresh load (owner, 30 Nov 2026), then Street interviews, On-camera comparisons, Discount offers.
   ───────────────────────────────────────────── */

export function elyonCategoryLabel(tr, id) {
  if (id === 'lifestyle') return tr('Lifestyle & social')
  if (id === 'street') return tr('Street interviews')
  if (id === 'comparison') return tr('On-camera comparisons')
  return tr('Discount offers')
}

export default function ElyonGallery() {
  const tr = useTr()
  return (
    <CategoryGallery
      slug="elyon"
      accent={{ hex: ACCENT, rgb: '201 166 104' }}
      sectionId="elyon-videos"
      categories={ELYON_GALLERY_CATEGORIES}
      videosOf={elyonCategory}
      labelOf={elyonCategoryLabel}
      tablistLabel={tr('Elyon Dubai video categories')}
      regionLabel={tr('Elyon Dubai paid ads. Scroll sideways to see more.')}
      heading={<>
        {tr('We’ve produced')}{' '}
        <span className="whitespace-nowrap text-[1.14em] font-extrabold" style={{ color: ACCENT }}>{tr('160+ creatives')}</span>{' '}
        {tr('for Elyon Dubai.')}
      </>}
    />
  )
}
