import { useEffect, useRef, useState } from 'react'
import GraspoHeroScene, { GraspoPile } from './GraspoHeroScene.jsx'
import { OFFER_PATHS } from '../../config.js'
import { useTr, hrefFor } from '../../i18n/tr.js'
import { currentLocale } from '../../i18n/locale.js'
import { isEnglish } from '../caseStudies/format.js'
import { heroCta } from '../caseStudies/cta.js'
import BrandText from '../BrandText.jsx'

/* The paper scene is drawn and animated left to right (its JS offsets are in screen pixels). In Arabic it runs as a dir="ltr" island, exactly as in English: sheets are objects, not text, and must never mirror
   or cross into the heading. `contents` keeps the wrapper out of the layout. */
/* Since Nov 2026 the Arabic page carries the same "Case Studies" header and switcher above the hero as English, so the scene's scroll sequence starts at the same point (the default offset); the Arabic-only shift is gone. */
const Island = ({ children }) => (currentLocale() === 'ar' ? <div dir="ltr" className="contents">{children}</div> : children)

/* ─────────────────────────────────────────────
   GRASPO CASE STUDY — HERO
   Lime accent, matching CONVRT's sitewide brand
   color (same as the CTA button and favicon).
───────────────────────────────────────────── */

const ACCENT = '#d5ff40'

const PROJECT_INFO = [
  { label: 'Client', value: 'Graspo' },
  { label: 'Industry', value: 'Printing & Manufacturing' },
  { label: 'Market', value: 'MENA / Arabic-speaking' },
  { label: 'Reporting Period', value: 'Jan – Jun 2026' },
]

function FadeUp({ children, inView, delay = 0, className = '' }) {
  return (
    <div
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'translateY(0)' : 'translateY(20px)',
        transition: `opacity 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  )
}

export default function GraspoHero() {
  const tr = useTr()
  const en = isEnglish()
  const ar = currentLocale() === 'ar'
  const cta = heroCta()
  const [inView, setInView] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    setInView(true)
  }, [])

  return (
    <section ref={ref} className="relative overflow-hidden pt-14 pb-4 md:pt-20 md:pb-6">
      {/* Ambient glow — lime, matches the sitewide brand color */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[520px] w-[900px] rounded-full opacity-[0.10] blur-[120px]"
        style={{ background: ACCENT }}
      />

      {/* The paper burst: two full-hero layers (far sheets behind the text, near sheets in front) fed by the stack below the buttons. */}
      <Island><GraspoHeroScene /></Island>

      <div className="relative z-10 mx-auto max-w-5xl px-5 md:px-8 text-center">
        <FadeUp inView={inView} delay={0}>
          <div
            className="inline-flex items-center gap-2.5 rounded-full border px-4 py-1.5 mb-8 backdrop-blur"
            style={{ borderColor: 'rgba(213,255,64,0.35)', background: 'rgba(213,255,64,0.08)' }}
          >
            <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: ACCENT }} />
            <span className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: ACCENT }}>
              <BrandText>{tr('Graspo × CONVRT Studio, Case Study')}</BrandText>
            </span>
          </div>
        </FadeUp>

        <FadeUp inView={inView} delay={90}>
          <p
            className="font-display font-bold tracking-display-xl leading-[1.05] text-[clamp(1.9rem,5vw,3.6rem)]"
            style={{ color: ACCENT }}
          >
            {tr('6 months')}
          </p>
          {/* The English headline stays on one line from md up (so does the Arabic one); the Spanish one is longer, so its two sentences stack instead of overflowing. */}
          <h1 className={`mt-2 font-display font-bold text-ink tracking-display-xl leading-[1.05] text-[clamp(1.9rem,5vw,3.6rem)] ${en || ar ? 'md:whitespace-nowrap' : ''}`}>
            {en ? '10.7M views. 75 inbound leads.' : ar ? tr('10.7M views. 75 inbound leads.') : <><span className="block">{tr('10.7M views.')}</span>{' '}<span className="block">{tr('75 inbound leads.')}</span></>}
          </h1>
        </FadeUp>

        <FadeUp inView={inView} delay={180}>
          <p className="mt-7 text-base md:text-lg text-ink-muted leading-relaxed max-w-3xl mx-auto">
            {tr('Graspo is an established European printing company. CONVRT Studio built its Arabic-first social presence, turning printing expertise into millions of views and real MENA inquiries.')}
          </p>
        </FadeUp>

        <FadeUp inView={inView} delay={260}>
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href={ar ? hrefFor(OFFER_PATHS.roadmap) : cta.href}
              {...(ar ? {} : cta.attrs)}
              className="cta-gradient inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-canvas"
            >
              {ar ? tr('Book a Creative Call') : cta.label}
              <svg viewBox="0 0 12 12" className="h-3.5 w-3.5" fill="none">
                <path d="M3 9L9 3M9 3H4M9 3V8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/graspo_khaleej/" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-hairline px-7 py-3.5 text-sm font-medium text-ink-muted hover:text-ink hover:border-hairline-strong transition-colors"
            >
              {tr('See the page')}
            </a>
          </div>
        </FadeUp>

        <Island><GraspoPile /></Island>

        <FadeUp inView={inView} delay={340} className="mt-10">
          <div className="rounded-3xl border border-hairline bg-surface-1/50 backdrop-blur-md px-6 py-7 md:px-10 md:py-8">
            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 text-center">
              {PROJECT_INFO.map((item) => (
                <div key={item.label}>
                  <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-subtle">
                    {tr(item.label)}
                  </dt>
                  <dd className="mt-2 text-[14px] leading-snug text-ink font-medium">
                    {item.value === 'Graspo' ? (ar ? 'غراسبو' : item.value) : tr(item.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </FadeUp>
      </div>
    </section>
  )
}
