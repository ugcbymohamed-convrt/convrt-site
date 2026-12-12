import ConceptCardsVisual from './ConceptCardsVisual.jsx'
import RoadmapCtas from './RoadmapCtas.jsx'

/* ─────────────────────────────────────────────
   HERO (Dec 2026): the offer and BOTH options, immediately, in every language. Copy: src/i18n/roadmapCopy.js (owner brief, verbatim headline and buttons).
   Mobile: copy → the two buttons → the reassurance line, nothing in between; the concept-card visual is shown from the large layout only (it would otherwise sit
   between the buttons and the form). The conversion panel (#start) follows straight after this section.
───────────────────────────────────────────── */

export default function RoadmapHero({ copy, locale }) {
  const ar = locale === 'ar'
  return (
    <section aria-labelledby="roadmap-h1" className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -top-48 left-1/2 h-[560px] w-[1100px] -translate-x-1/2 rounded-full bg-lime/10 blur-[160px]" />

      <div className="relative mx-auto max-w-7xl px-5 pb-8 pt-8 md:px-8 md:pb-10 md:pt-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-7">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-hairline bg-surface-1/60 px-3.5 py-1.5 backdrop-blur">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lime" aria-hidden="true" />
              <span className={`font-medium text-ink-muted ${ar ? 'text-[13px]' : 'text-[11px] uppercase tracking-[0.16em] sm:text-xs sm:tracking-[0.18em]'}`}>{copy.hero.eyebrow}</span>
            </div>

            <h1
              id="roadmap-h1"
              className={`mt-5 font-display font-bold text-ink ${
                ar
                  ? 'text-[2rem] leading-[1.3] min-[400px]:text-[2.3rem] sm:text-[2.75rem] lg:text-[2.9rem] xl:text-[3.3rem]'
                  : locale === 'en'
                    ? 'tracking-display-xl text-[2.35rem] leading-[1.04] min-[400px]:text-[2.7rem] sm:text-[3.2rem] md:text-[3.6rem] xl:text-[4rem]'
                    : 'tracking-display-xl text-[2rem] leading-[1.06] min-[400px]:text-[2.3rem] sm:text-[2.8rem] md:text-[3.1rem] xl:text-[3.5rem]'
              }`}
            >
              {copy.hero.headline}
            </h1>

            <p className={`mt-5 max-w-xl text-base text-ink-muted md:text-lg ${ar ? 'leading-[1.9]' : 'leading-relaxed'}`}>{copy.hero.supporting}</p>

            <RoadmapCtas copy={copy} location="hero" className="mt-7" />

            <p className="mt-4 flex items-center gap-2 text-sm text-ink-subtle">
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-lime" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {copy.hero.reassurance}
            </p>
          </div>

          <div className="hidden min-w-0 lg:col-span-5 lg:block">
            <div className="mx-auto max-w-[420px]"><ConceptCardsVisual /></div>
          </div>
        </div>
      </div>
    </section>
  )
}
