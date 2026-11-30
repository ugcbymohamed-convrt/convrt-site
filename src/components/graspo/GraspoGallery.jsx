import { useTr } from '../../i18n/tr.js'
import { GRASPO_GALLERY_CATEGORIES, galleryCategory } from '../../content/graspoGallery.js'
import CategoryGallery from '../gallery/CategoryGallery.jsx'
export { formatViews } from '../gallery/GalleryCarousel.jsx'

/* ─────────────────────────────────────────────
   GRASPO CASE STUDY: "We've created 180 videos for Graspo and counting."  (replaces "What actually ran on the feed." and its three phone mockups, same place, all four languages)

   One heading, four category tabs, ONE carousel (src/components/gallery/CategoryGallery.jsx, shared with the Elyon Dubai gallery and the Showcase's client rows). Nothing else: no eyebrow, no introduction, no descriptions, no creator badges.
   DATA. src/content/graspoGallery.js: 18 videos in 4 categories, one inventory for every language (the videos are Arabic-language content; only the interface is translated). Folder order is the order.
   The first category's exact owner-supplied view counts are shown on its cards (ViewsBadge); the first category is selected on every fresh load.
   ───────────────────────────────────────────── */

export function graspoCategoryLabel(tr, id) {
  if (id === 'million') return tr('Millions of views')
  if (id === 'quality') return tr('Print quality & expertise')
  if (id === 'team') return tr('Meet the team')
  return tr('Sharjah Book Fair interviews')
}

export default function GraspoGallery() {
  const tr = useTr()
  return (
    <CategoryGallery
      slug="graspo"
      categories={GRASPO_GALLERY_CATEGORIES}
      videosOf={galleryCategory}
      labelOf={graspoCategoryLabel}
      tablistLabel={tr('Graspo video categories')}
      regionLabel={tr('Graspo videos. Scroll sideways to see more.')}
      heading={<>
        {tr('We’ve created')}{' '}
        <span className="whitespace-nowrap text-[1.14em] font-extrabold text-lime">{tr('180 videos')}</span>{' '}
        {tr('for Graspo and counting.')}
      </>}
    />
  )
}
