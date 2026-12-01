import { Reveal, SectionHeader } from '../roadmap/shared.jsx'
import { useTr } from '../../i18n/tr.js'

/* ─────────────────────────────────────────────
   HOW IT WORKS — three steps joined by a connector: horizontal on md+, vertical on
   small screens. Pure markup + CSS, no animation beyond the shared scroll reveal.
───────────────────────────────────────────── */

const STEPS = [
  { title: 'Make the Introduction', text: 'Know a brand that needs better video ads? Connect them with CONVRT Studio.' },
  { title: 'We Take It From There', text: 'We handle the conversation, creative strategy, and production.' },
  { title: 'Everyone Wins', text: 'You get rewarded. Your referral gets a FREE Creative Upgrade.' },
]

export default function ReferralHowItWorks() {
  const tr = useTr()
  return (
    <section
      id="how-it-works"
      tabIndex={-1}
      aria-labelledby="how-heading"
      className="relative scroll-mt-20 py-16 outline-none md:scroll-mt-24 md:py-24"
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal>
          <SectionHeader id="how-heading" eyebrow={tr('How it works')} title={tr('Three Steps. That’s It.')} />
        </Reveal>

        <ol className="mt-14 grid grid-cols-1 gap-0 md:grid-cols-3 md:gap-8">
          {STEPS.map((step, i) => {
            const last = i === STEPS.length - 1
            return (
              <li key={step.title} className={`relative ${last ? '' : 'pb-10 md:pb-0'}`}>
                <Reveal delay={i * 110}>
                  <div className="flex items-start gap-5 md:block">
                    <span
                      className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border font-display text-xl font-bold tabular-nums ${
                        last ? 'border-magenta/50 bg-magenta/10 text-magenta' : 'border-lime/50 bg-lime/10 text-lime'
                      }`}
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 md:mt-6">
                      <h3 className="font-display text-xl font-bold tracking-snug text-ink">
                        <span className="sr-only">{tr('Step')} {i + 1}: </span>
                        {tr(step.title)}
                      </h3>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted">{tr(step.text)}</p>
                    </div>
                  </div>
                </Reveal>

                {!last && (
                  <>
                    {/* mobile: vertical connector between the number tiles */}
                    <span aria-hidden="true" className="absolute left-7 top-16 bottom-2 w-px -translate-x-1/2 border-l border-dashed border-hairline-strong md:hidden" />
                    {/* md+: horizontal connector into the next column */}
                    <span aria-hidden="true" className="absolute left-[72px] top-7 hidden h-px border-t border-dashed border-hairline-strong md:block md:-right-6" />
                  </>
                )}
              </li>
            )
          })}
        </ol>

      </div>
    </section>
  )
}
