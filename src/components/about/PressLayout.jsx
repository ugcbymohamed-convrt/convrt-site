import { useEffect, useRef } from 'react'
import { captureAttribution, trackEvent } from '../../lib/analytics.js'
import { useDocumentHead } from '../../lib/useDocumentHead.js'
import { pageHead } from '../../seo/siteSeo.js'
import { PATHS } from '../../routes.js'
import { CONVRT_STATS } from '../../lib/siteStats.js'
import { localizeStat } from '../../i18n/format.js'
import { frTypography } from '../../i18n/fr/typography.js'
import { hrefFor } from '../../i18n/tr.js'
import { forward } from '../../lib/rtl.js'
import { Reveal } from '../roadmap/shared.jsx'
import { Inline } from '../../TrustPage.jsx'
import { Badge, Glow } from './aboutParts.jsx'

/* COMPANY FACTS AND PRESS (/press in four languages): one restrained page that states, in plain crawlable HTML, who CONVRT Studio is (docs/brand-entity.md). The words come from src/content/press.js;
   the shape is { badge, h1 { lead, accent }, intro, facts { heading, items [{ label, text }] }, boilerplate { heading, text }, profiles { heading, intro, items [{ label, text, href }] },
   experience { heading, labels, disclaimer }, client { heading, text }, assets { heading, intro, items [{ label, href }] }, closing { heading, text, aboutLink } }.
   The company facts are a description list (<dl>). The founder-experience figures come from src/lib/siteStats.js and are printed ONLY in their own section with the disclosure under them, never among the
   company facts. The design is the About page's (same parts, same tokens); Arabic is right-to-left through the site's automatic mirroring. */

const FIGURE_KEYS = ['videos', 'views', 'clients', 'returningClients']
const linkCls = 'font-medium text-ink underline decoration-lime/60 underline-offset-4 transition-colors hover:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime'

export default function PressLayout({ content: c, locale }) {
  const rtl = locale === 'ar'
  const t = locale === 'fr' ? frTypography : (s) => s
  useDocumentHead(pageHead(PATHS.press))

  const viewed = useRef(false)
  useEffect(() => {
    captureAttribution()
    if (viewed.current) return // StrictMode double-invokes effects in dev
    viewed.current = true
    trackEvent('press_page_view')
  }, [])

  const lh = rtl ? 'leading-[1.9]' : 'leading-relaxed'
  const h2Class = rtl ? 'font-display font-bold text-ink leading-[1.35]' : 'font-display font-bold leading-[1.06] tracking-display text-ink'
  const text = (s) => <Inline text={t(s)} rtl={rtl} />
  const card = 'rounded-3xl border border-hairline-strong bg-surface-1/70 p-6'

  return (
    <>
      {/* ── Hero ── */}
      <section aria-labelledby="press-h1" className="relative overflow-x-clip">
        <Glow className="-top-48 left-1/2 h-[560px] w-[1100px] -translate-x-1/2 bg-lime/[0.09] blur-[170px]" />
        <div className="relative mx-auto max-w-4xl px-5 pb-14 pt-14 text-center md:px-8 md:pb-20 md:pt-20">
          <Reveal early>
            <Badge>{t(c.badge)}</Badge>
            <h1
              id="press-h1"
              className={rtl ? 'mt-7 font-display font-bold text-ink leading-[1.3]' : 'mt-7 font-display font-bold leading-[1.04] tracking-display-xl text-ink'}
              style={{ fontSize: rtl ? 'clamp(2.1rem, 5.6vw, 4rem)' : 'clamp(2.3rem, 5.8vw, 4.3rem)' }}
            >
              <span className="block">{t(c.h1.lead)}</span>{' '}
              <span className="block text-lime">{t(c.h1.accent)}</span>
            </h1>
            <p className={`mx-auto mt-6 max-w-2xl text-balance text-base text-ink-muted md:text-lg ${lh}`}>{text(c.intro)}</p>
          </Reveal>
        </div>
      </section>

      {/* ── Company facts: one description list (dt/dd) per fact ── */}
      <section aria-labelledby="press-facts" className="relative py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <Reveal className="text-center">
            <h2 id="press-facts" className={`text-[2rem] sm:text-[2.6rem] md:text-5xl ${h2Class}`}>{t(c.facts.heading)}</h2>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            {c.facts.items.map(({ label, text: body }, i) => (
              <Reveal key={label} delay={(i % 2) * 90} className="h-full">
                <dl className={`${card} h-full`}>
                  <dt className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">{t(label)}</dt>
                  <dd className={`mt-3 text-[15px] text-ink-muted ${lh}`}>{text(body)}</dd>
                </dl>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Short description for press and directories ── */}
      <section aria-labelledby="press-boilerplate" className="relative py-10 md:py-14">
        <div className="mx-auto max-w-4xl px-5 md:px-8">
          <Reveal>
            <div className="rounded-3xl border border-lime/30 bg-lime/[0.06] px-6 py-7 md:px-9 md:py-9">
              <h2 id="press-boilerplate" className={`text-[1.4rem] sm:text-[1.7rem] ${h2Class}`}>{t(c.boilerplate.heading)}</h2>
              <p className={`mt-4 text-base font-medium text-ink md:text-lg ${lh}`}>{text(c.boilerplate.text)}</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Official profiles ── */}
      <section aria-labelledby="press-profiles" className="relative py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-5 md:px-8">
          <Reveal className="text-center">
            <h2 id="press-profiles" className={`text-[1.8rem] sm:text-[2.3rem] md:text-[2.6rem] ${h2Class}`}>{t(c.profiles.heading)}</h2>
            <p className={`mx-auto mt-4 max-w-2xl text-base text-ink-muted ${lh}`}>{text(c.profiles.intro)}</p>
          </Reveal>
          <ul className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-3">
            {c.profiles.items.map((p, i) => (
              <li key={p.href}>
                <Reveal delay={i * 80} className="h-full">
                  <a href={p.href} target="_blank" rel="noopener noreferrer" className={`${card} group block h-full transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-lime/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime motion-reduce:transition-none motion-reduce:hover:translate-y-0`}>
                    <span className={`font-display text-lg font-bold text-ink transition-colors group-hover:text-lime ${rtl ? 'leading-[1.5]' : 'leading-snug'}`}>{t(p.label)}</span>
                    <span className={`mt-2 block text-[15px] text-ink-muted ${lh}`}>{t(p.text)}</span>
                  </a>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── The founder's experience: separate from the company facts, disclosure always printed ── */}
      <section aria-labelledby="press-figures" className="relative py-12 md:py-16">
        <div className="mx-auto max-w-5xl px-5 md:px-8">
          <Reveal className="text-center">
            <h2 id="press-figures" className={`text-[1.8rem] sm:text-[2.3rem] md:text-[2.6rem] ${h2Class}`}>{t(c.experience.heading)}</h2>
          </Reveal>
          <ul className="mt-9 grid grid-cols-2 gap-3.5 md:grid-cols-4">
            {FIGURE_KEYS.map((key, i) => (
              <li key={key}>
                <Reveal delay={i * 80} className="h-full">
                  <div className="h-full rounded-3xl border border-hairline-strong bg-surface-1/70 px-4 py-7 text-center">
                    <p {...(locale === 'en' ? {} : { dir: 'ltr' })} className="font-display text-[1.8rem] font-bold tabular-nums leading-none tracking-display text-lime sm:text-4xl">{t(localizeStat(locale, CONVRT_STATS[key]))}</p>
                    <p className={rtl ? 'mt-3 text-sm text-ink-muted leading-[1.7]' : 'mt-3 text-sm leading-snug text-ink-muted'}>{t(c.experience.labels[key])}<span aria-hidden="true">*</span></p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
          <Reveal>
            <p className={`mx-auto mt-6 max-w-3xl text-center text-[13.5px] text-ink-muted ${rtl ? 'leading-[1.8]' : 'leading-relaxed'}`}>*{' '}{text(c.experience.disclaimer)}</p>
          </Reveal>
        </div>
      </section>

      {/* ── Published client work ── */}
      <section aria-labelledby="press-clients" className="relative py-10 md:py-14">
        <div className="mx-auto max-w-3xl px-5 text-center md:px-8">
          <Reveal>
            <h2 id="press-clients" className={`text-[1.6rem] sm:text-[2rem] ${h2Class}`}>{t(c.client.heading)}</h2>
            <p className={`mt-4 text-base text-ink-muted md:text-lg ${lh}`}>{text(c.client.text)}</p>
          </Reveal>
        </div>
      </section>

      {/* ── Brand assets ── */}
      <section aria-labelledby="press-assets" className="relative py-10 md:py-14">
        <div className="mx-auto max-w-3xl px-5 text-center md:px-8">
          <Reveal>
            <h2 id="press-assets" className={`text-[1.6rem] sm:text-[2rem] ${h2Class}`}>{t(c.assets.heading)}</h2>
            <p className={`mt-4 text-base text-ink-muted md:text-lg ${lh}`}>{text(c.assets.intro)}</p>
            <ul className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-8">
              {c.assets.items.map((a) => (
                <li key={a.href}><a href={a.href} className={linkCls}>{t(a.label)}</a></li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* ── Press and partnership enquiries ── */}
      <section aria-labelledby="press-contact" className="relative pb-20 pt-10 md:pb-28 md:pt-14">
        <div className="mx-auto max-w-3xl px-5 text-center md:px-8">
          <Reveal>
            <h2 id="press-contact" className={`text-[1.6rem] sm:text-[2rem] ${h2Class}`}>{t(c.closing.heading)}</h2>
            <p className={`mt-4 text-base text-ink-muted md:text-lg ${lh}`}>{text(c.closing.text)}</p>
            <p className="mt-6"><a href={hrefFor(PATHS.about)} className={linkCls}>{t(c.closing.aboutLink)} <span aria-hidden="true">{forward()}</span></a></p>
          </Reveal>
        </div>
      </section>
    </>
  )
}
