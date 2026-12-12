import { forward } from '../../lib/rtl.js'
import { roadmapTrack } from '../../lib/roadmapTracking.js'

/* The two conversion buttons, used in the hero (location "hero") and the final section (location "footer"). Both open the ONE conversion panel on the page
   (#start, RoadmapStart.jsx) in the chosen mode: there is never a second form or a second calendar. Without JavaScript they are plain links to #start. */

export const START_EVENT = 'convrt:roadmap-start'

/* Tells the panel which option to show and where the click came from. */
export function openRoadmapStart(mode, location) {
  if (typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent(START_EVENT, { detail: { mode, location } }))
  } catch { /* very old browser: the #start link still scrolls there */ }
}

export const primaryBtn =
  'cta-gradient group inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold text-canvas ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime disabled:cursor-wait disabled:opacity-70'

export const secondaryBtn =
  'inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-hairline-strong bg-white/[0.03] px-7 py-3.5 text-[15px] font-semibold text-ink ' +
  'transition-colors hover:border-lime/50 hover:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none'

export default function RoadmapCtas({ copy, location, className = '' }) {
  const go = (mode) => (e) => {
    e.preventDefault()
    roadmapTrack(mode === 'booking' ? 'roadmap_apply_click' : 'roadmap_message_click', { conversion_path: mode, cta_location: location })
    openRoadmapStart(mode, location)
  }
  return (
    <div className={`flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center ${className}`}>
      <a href="#start" onClick={go('booking')} className={primaryBtn} data-cta="booking">
        {copy.hero.primary}
        <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none">{forward()}</span>
      </a>
      <a href="#start" onClick={go('message')} className={secondaryBtn} data-cta="message">
        {copy.hero.secondary}
      </a>
    </div>
  )
}
