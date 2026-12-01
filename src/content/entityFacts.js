/* WHO CONVRT STUDIO IS, in one place (docs/brand-entity.md).

   Every public statement that identifies the company (the homepage definition, the "What is CONVRT Studio?" FAQ answer, the About "at a glance" pricing line, the /press company-facts
   page and the Organization JSON-LD) reads from this file or from src/seo/businessKnowledge.js, so the wording cannot drift between pages or languages.

   RULES (owner decisions, CLAUDE.md):
   • Only facts already published on the site or confirmed by the owner. No founding date, team size, office, rating, award or client count that was not confirmed.
   • The four founder-experience statistics (src/lib/siteStats.js) are the FOUNDER's combined professional experience, never "CONVRT Studio's" figures: they appear
     ONLY under the founder-experience attribution (src/lib/siteStats.js), never in a company definition or in structured data.
   • No other company is named, compared or contrasted anywhere on the public site.
   • Prices come from the business data through money(); Arabic never carries VAT wording. */

import { SPRINT, ORGANIC } from '../seo/businessKnowledge.js'
import { money } from '../i18n/money.js'

/* The English definition. ONE sentence pair: what it is, what it makes, for whom. The homepage block, the FAQ answer and the press boilerplate all print it. The es/fr/ar dictionaries translate it
   by this exact sentence (the build refuses a translated page whose lookup misses). */
export const ENTITY_DEFINITION =
  'CONVRT Studio (convrt.studio) is a founder-led creative video production studio. We produce human-led UGC ads, SaaS and app videos, spokesperson videos and organic social video for businesses, with creative strategy, scripting, creator casting, filming and editing handled in one place.'

/* Second FAQ paragraph: audience, languages, founder, country of registration, official website. */
export const ENTITY_FAQ_DETAIL =
  'We work with businesses only, in English, Spanish, French and Arabic. CONVRT Studio is run by its founder, Mohamed Doukkali Azizi, and operated as a self-employed professional (autónomo) registered in Spain. Its official website is convrt.studio.'

/* The pricing line, in each language: the amounts are the language's own approved prices for the same packages, looked up through money(); never typed, never converted. Arabic carries no VAT wording (owner, 26 Nov 2026). `link` is the already-built [[label|/pricing]] token. */
export function pricingLine(locale) {
  const paid = money(SPRINT.monthly, locale)
  const organic = money(ORGANIC.light.monthly, locale)
  switch (locale) {
    case 'es':
      return `Los packs de publicidad de pago en redes sociales parten de ${paid} al mes y los de contenido orgánico de ${organic} al mes, sin IVA; también ofrecemos proyectos puntuales y packs a medida. Consulta los entregables y las condiciones en la [[página de precios|/pricing]].`
    case 'fr':
      return `Les formules de publicité payante sur les réseaux sociaux démarrent à ${paid} par mois et celles de contenu organique à ${organic} par mois, hors TVA ; des projets ponctuels et des formules sur mesure sont aussi possibles. Les livrables et les conditions figurent sur la [[page Tarifs|/pricing]].`
    case 'ar':
      return `تبدأ باقات الإعلانات المدفوعة على منصات التواصل الاجتماعي من ${paid} شهريًا، وباقات المحتوى العضوي من ${organic} شهريًا. وتتوفر أيضًا مشاريع لمرة واحدة وباقات مخصصة. تجد المخرجات والشروط في [[صفحة الأسعار|/pricing]].`
    default:
      return `Paid social packages start at ${paid} per month and organic social packages at ${organic} per month, excluding VAT. One-off projects and custom packages are also available. Deliverables and terms are on the [[Pricing page|/pricing]].`
  }
}
