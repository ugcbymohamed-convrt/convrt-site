import { useState } from 'react'
import { Reveal, SectionHeader } from './shared.jsx'

/* Accessible accordion: each question is a <button aria-expanded aria-controls>
   inside a heading; each answer is a labelled region. Collapsed answers are
   visibility:hidden so they leave the tab order and accessibility tree. */

/* Copy: src/i18n/roadmapCopy.js (copy.faq). Since Dec 2026 no answer mentions qualifying: every brand can book or write. The page has no FAQ structured data (it is noindex). */
export default function RoadmapFAQ({ copy, locale }) {
  const [open, setOpen] = useState(() => new Set())
  const toggle = (i) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(i) ? next.delete(i) : next.add(i)
      return next
    })

  return (
    <section aria-labelledby="faq-heading" className="relative py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-5 md:px-8">
        <Reveal>
          <SectionHeader id="faq-heading" eyebrow={copy.faq.eyebrow} title={copy.faq.heading} />
        </Reveal>

        <Reveal className="mt-10 md:mt-12">
          <div className="border-t border-hairline">
            {copy.faq.items.map((item, i) => {
              const isOpen = open.has(i)
              const btnId = `roadmap-faq-q-${i}`
              const panelId = `roadmap-faq-a-${i}`
              return (
                <div key={item.q} className="border-b border-hairline">
                  <h3>
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggle(i)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-5 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
                    >
                      <span className={`text-base font-semibold leading-snug transition-colors motion-reduce:transition-none md:text-lg ${isOpen ? 'text-ink' : 'text-ink/80'}`}>
                        {item.q}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 shrink-0 items-center justify-center transition-transform duration-300 motion-reduce:transition-none ${isOpen ? 'rotate-45' : ''}`}
                      >
                        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                          <path d="M8 2v12M2 8h12" stroke={isOpen ? '#d5ff40' : 'rgba(255,255,255,0.45)'} strokeWidth="1.75" strokeLinecap="round" />
                        </svg>
                      </span>
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    className={`grid transition-[grid-template-rows,visibility] duration-300 ease-out motion-reduce:transition-none ${isOpen ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'}`}
                  >
                    <div className="overflow-hidden">
                      <p className={`pb-6 pr-8 text-[15px] text-ink-muted ${locale === 'ar' ? 'leading-[1.9]' : 'leading-[1.75]'}`}>{item.a}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
