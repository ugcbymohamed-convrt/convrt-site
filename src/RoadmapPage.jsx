import { useEffect, useRef } from 'react'
import SectionDivider from './components/SectionDivider.jsx'
import RoadmapHero from './components/roadmap/RoadmapHero.jsx'
import RoadmapStart from './components/roadmap/RoadmapStart.jsx'
import { RoadmapBenefits, RoadmapExample, RoadmapTrust, RoadmapFinal } from './components/roadmap/RoadmapSections.jsx'
import RoadmapFAQ from './components/roadmap/RoadmapFAQ.jsx'
import { captureAttribution } from './lib/analytics.js'
import { roadmapTrack } from './lib/roadmapTracking.js'
import { OFFER_PATHS } from './config.js'
import { useDocumentHead } from './lib/useDocumentHead.js'
import { pageHead } from './seo/siteSeo.js'
import { currentLocale } from './i18n/locale.js'
import { roadmapCopy } from './i18n/roadmapCopy.js'

/* ─────────────────────────────────────────────
   FREE CREATIVE GROWTH ROADMAP (/creative-growth-roadmap, /es|fr|ar/…), redesigned Dec 2026 (docs/roadmap-free-call.md).
   No qualification questionnaire: every brand can book the free strategy call or send a message.

   Order: hero (offer + both buttons) → the ONE conversion panel (#start: booking form → embedded calendar, or the message form) → what you get → an illustrative
   concept → who you talk to → FAQ → final CTA (the same two buttons, opening the same panel). The English explainer video that used to open the page is not shown:
   it presented the earlier application flow and pushed both options below the fold (RoadmapVideo.jsx is kept for a possible new recording).
───────────────────────────────────────────── */

export default function RoadmapPage() {
  useDocumentHead(pageHead(OFFER_PATHS.roadmap))
  const locale = currentLocale()
  const copy = roadmapCopy(locale)

  const viewed = useRef(false)
  useEffect(() => {
    captureAttribution()
    if (viewed.current) return // StrictMode double-invokes effects in dev
    viewed.current = true
    roadmapTrack('roadmap_page_view')
  }, [])

  return (
    <>
      <RoadmapHero copy={copy} locale={locale} />
      <RoadmapStart copy={copy} locale={locale} />
      <SectionDivider />
      <RoadmapBenefits copy={copy} locale={locale} />
      <RoadmapExample copy={copy} locale={locale} />
      <SectionDivider />
      <RoadmapTrust copy={copy} locale={locale} />
      <SectionDivider />
      <RoadmapFAQ copy={copy} locale={locale} />
      <RoadmapFinal copy={copy} locale={locale} />
    </>
  )
}
