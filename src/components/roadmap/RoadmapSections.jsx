import { Reveal, SectionHeader } from './shared.jsx'
import RoadmapCtas from './RoadmapCtas.jsx'
import { CONVRT_STATS, FOUNDER_EXPERIENCE } from '../../lib/siteStats.js'
import { stat, ltrRun } from '../caseStudies/format.js'
import { forward } from '../../lib/rtl.js'
import { hrefFor, tr } from '../../i18n/tr.js'
import { trackEvent } from '../../lib/analytics.js'

/* Supporting sections of the Roadmap page (Dec 2026): what you get, one illustrative concept, who you talk to, final CTA. Copy: src/i18n/roadmapCopy.js.
   Kept deliberately short: three benefits, one example card, three founder-experience figures with their attribution, two case-study links. */

const ICONS = {
  0: <path d="M4 5.5h16M4 12h16M4 18.5h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
  1: <path d="M5 7.5h9a4 4 0 010 8H9l-4 3v-11z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />,
  2: <path d="M5 19l5-6 3.5 3.5L19 9M15 9h4v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />,
}

const head = (locale) => (locale === 'ar' ? 'leading-[1.4]' : 'leading-snug tracking-display')

export function RoadmapBenefits({ copy, locale }) {
  return (
    <section aria-labelledby="benefits-heading" className="relative py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Reveal><SectionHeader id="benefits-heading" eyebrow={copy.benefits.eyebrow} title={copy.benefits.heading} /></Reveal>
        <ul className="mt-10 grid grid-cols-1 gap-4 md:mt-12 md:grid-cols-3 md:gap-5">
          {copy.benefits.items.map((item, i) => (
            <li key={item.title}>
              <Reveal delay={i * 60} className="h-full">
                <div className="h-full rounded-3xl border border-hairline bg-surface-1/60 p-6 md:p-7">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-lime/30 bg-lime/10 text-lime">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">{ICONS[i]}</svg>
                  </span>
                  <h3 className={`mt-5 font-display text-lg font-bold text-ink md:text-xl ${head(locale)}`}>{item.title}</h3>
                  <p className={`mt-2 text-[15px] text-ink-muted ${locale === 'ar' ? 'leading-[1.85]' : 'leading-relaxed'}`}>{item.body}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function RoadmapExample({ copy, locale }) {
  const ex = copy.example
  return (
    <section aria-labelledby="example-heading" className="relative py-14 md:py-20">
      <div className="mx-auto max-w-4xl px-5 md:px-8">
        <Reveal><SectionHeader id="example-heading" eyebrow={ex.eyebrow} title={ex.heading} /></Reveal>
        <Reveal className="mt-10 md:mt-12">
          <article className="relative overflow-hidden rounded-[28px] border border-hairline-strong bg-surface-1/80 shadow-[0_40px_90px_-50px_rgba(0,0,0,0.9)]" aria-label={`${ex.label}: ${ex.rows[0].value}`}>
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-lime/[0.08] blur-[80px]" />
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4 sm:px-8">
              <span className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-xs font-semibold text-lime">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" aria-hidden="true" />
                {ex.label}
              </span>
              <span className="font-display text-sm font-semibold tabular-nums text-ink-subtle" aria-hidden="true">01 / 05</span>
            </div>
            <dl className="relative divide-y divide-hairline">
              {ex.rows.map((row) => (
                <div key={row.key} className="grid grid-cols-1 gap-1.5 px-5 py-4 sm:grid-cols-[180px_1fr] sm:gap-6 sm:px-8 sm:py-5">
                  <dt className={`text-xs font-semibold uppercase text-ink-subtle ${locale === 'ar' ? '' : 'tracking-[0.14em]'} sm:pt-1`}>{row.label}</dt>
                  <dd className={`text-[15px] md:text-base ${row.key === 'hook' ? 'font-display text-lg font-bold text-lime md:text-xl' : 'text-ink'} ${locale === 'ar' ? 'leading-[1.85]' : 'leading-relaxed'}`}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </article>
          <p className="mx-auto mt-4 max-w-2xl text-center text-[13px] leading-relaxed text-ink-subtle">{ex.note}</p>
        </Reveal>
      </div>
    </section>
  )
}

export function RoadmapTrust({ copy, locale }) {
  const t = copy.trust
  return (
    <section aria-labelledby="trust-heading" className="relative py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Reveal>
          <SectionHeader id="trust-heading" eyebrow={t.eyebrow} title={t.heading}>{t.intro}</SectionHeader>
        </Reveal>

        <Reveal className="mt-10">
          <dl className="mx-auto grid max-w-3xl grid-cols-3 gap-3 sm:gap-5">
            {t.stats.map((s) => (
              <div key={s.key} className="rounded-2xl border border-hairline bg-surface-1/60 px-3 py-5 text-center sm:px-5">
                <dt className="sr-only">{tr(s.label)}</dt>
                <dd>
                  <span className="block font-display text-2xl font-bold tabular-nums text-ink sm:text-4xl">{ltrRun(stat(CONVRT_STATS[s.key]))}<span className="text-lime" aria-hidden="true">*</span></span>
                  <span className="mt-1.5 block text-[12px] leading-snug text-ink-muted sm:text-sm" aria-hidden="true">{tr(s.label)}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mx-auto mt-4 max-w-2xl text-center text-xs leading-relaxed text-ink-subtle"><span className="text-lime" aria-hidden="true">*</span> {tr(FOUNDER_EXPERIENCE.footnote)}</p>
        </Reveal>

        <Reveal className="mt-10">
          <h3 className={`text-center font-display text-lg font-bold text-ink ${head(locale)}`}>{t.caseHeading}</h3>
          <ul className="mx-auto mt-5 grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
            {t.cases.map((c) => (
              <li key={c.key}>
                <a
                  href={hrefFor(c.href)}
                  onClick={() => trackEvent('case_study_click', { page: 'roadmap', case_study: c.key })}
                  className="group flex h-full flex-col rounded-3xl border border-hairline bg-surface-1/60 p-6 transition-colors hover:border-lime/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none"
                >
                  <span className="font-display text-xl font-bold text-ink">{c.name}</span>
                  <span className={`mt-2 flex-1 text-[15px] text-ink-muted ${locale === 'ar' ? 'leading-[1.85]' : 'leading-relaxed'}`}>{c.body}</span>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-lime">
                    {c.cta}<span aria-hidden="true">{forward()}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}

export function RoadmapFinal({ copy, locale }) {
  return (
    <section aria-labelledby="final-heading" className="relative overflow-hidden py-16 md:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle, rgba(213,255,64,0.09) 0%, transparent 60%)' }} />
      <div className="relative mx-auto max-w-3xl px-5 text-center md:px-8">
        <h2 id="final-heading" className={`font-display text-[2rem] font-bold text-ink sm:text-[2.6rem] ${locale === 'ar' ? 'leading-[1.35]' : 'leading-[1.06] tracking-display'}`}>{copy.final.heading}</h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-ink-muted md:text-lg">{copy.final.body}</p>
        <RoadmapCtas copy={copy} location="footer" className="mt-8 justify-center" />
        <p className="mt-4 text-sm text-ink-subtle">{copy.hero.reassurance}</p>
      </div>
    </section>
  )
}
