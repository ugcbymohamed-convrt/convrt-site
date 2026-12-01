import { ENTITY_DEFINITION } from '../../content/entityFacts.js'
import { ABOUT_PATH, PRESS_PATH } from '../../config.js'
import { useTr, useHref } from '../../i18n/tr.js'
import { currentLocale } from '../../i18n/locale.js'
import { forward } from '../../lib/rtl.js'

/* "What is CONVRT Studio?": a short, factual definition in the page's own HTML (docs/brand-entity.md), on every language's homepage, between the client work and the services.
   It is plain text that is present in the static HTML without any interaction (the FAQ answer is too, but an accordion's answer is easy for a reader to miss). The sentence is ENTITY_DEFINITION
   (src/content/entityFacts.js), the same words as the first FAQ answer and the company-facts page; it carries no statistic and names no other company. Two links lead to the About page and the facts page. */
export default function CompanyDefinition() {
  const tr = useTr()
  const href = useHref()
  const rtl = currentLocale() === 'ar'
  const link = 'inline-flex items-center gap-1.5 font-medium text-ink underline decoration-lime/60 underline-offset-4 transition-colors hover:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime'
  return (
    <section id="what-is-convrt-studio" aria-labelledby="what-is-convrt-studio-h" className="relative py-14 md:py-20">
      <div className="mx-auto max-w-3xl px-5 text-center md:px-8">
        <h2 id="what-is-convrt-studio-h" className={`font-display font-bold text-ink ${rtl ? 'leading-[1.4]' : 'leading-tight tracking-snug'} text-[1.6rem] sm:text-[2rem] md:text-[2.25rem]`}>
          {tr('What is CONVRT Studio?')}
        </h2>
        <p className={`mx-auto mt-5 max-w-2xl text-balance text-base text-ink-muted md:text-lg ${rtl ? 'leading-[1.9]' : 'leading-relaxed'}`}>{tr(ENTITY_DEFINITION)}</p>
        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[15px]">
          <a href={href(ABOUT_PATH)} className={link}>{tr('About CONVRT Studio')} <span aria-hidden="true">{forward()}</span></a>
          <a href={href(PRESS_PATH)} className={link}>{tr('CONVRT Studio company facts and official profiles')} <span aria-hidden="true">{forward()}</span></a>
        </p>
      </div>
    </section>
  )
}
