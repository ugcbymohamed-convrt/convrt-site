/* Reusable JSON-LD (schema.org) builders. Pure functions: they run in the build (static HTML), the browser
   (useDocumentHead) and `node --test`.

   Principles
   • Everything comes from src/seo/businessKnowledge.js and the visible pricing FAQ, so structured data cannot disagree
     with what the page says.
   • Entities have STABLE @ids (ORG_ID, WEBSITE_ID, one per service) and refer to each other by @id.
   • No invented facts: no ratings, reviews, addresses, awards, credentials, geographic service areas or prices that are
     not on the page. Nothing here promises rankings, AI citations or results.
   • A recurring monthly fee is always expressed as a per-month UnitPriceSpecification, never as a total contract cost,
     and one-off prices are separate Offers in the currency they are shown in on the page.
   • Services are marked up as Service + Offer. Product markup is deliberately not used.
   • Blog articles keep their own helpers (src/lib/blog/seo.js), which reference the Organization defined here. */

import { ORG_DESCRIPTION, ORG_DISAMBIGUATION } from '../i18n/orgDescription.js'
import { SITE_URL, TRUST_PAGES_PUBLISHED } from '../config.js'
import {
  adVersions, BRAND, CORE_SERVICES, PRODUCTION_LANGUAGES, SPRINT, SPRINT_PLUS, ORGANIC, COMMITMENT, ORGANIC_COMMITMENT,
  USAGE_RIGHTS, RAW_FOOTAGE, CUSTOM_PACKAGES, formatMoney,
} from './businessKnowledge.js'
import { PRICING_FAQ, faqAnswerText } from './pricingFaq.js'
import { HOME_FAQ, homeFaqText } from './homeFaq.js'
import { UGC_FAQ } from './ugcFaq.js'
import { SPOKESPERSON_FAQ } from './spokespersonFaq.js'
import { ORGANIC_SOCIAL_FAQ } from './organicSocialFaq.js'
import { SAAS_FAQ } from './saasFaq.js'
import { PATHS } from '../routes.js'
import { streamIframe } from '../lib/streamHost.js'
import { selectOurWork, isDisplayable, posterUrl, hlsUrl, titleOf } from '../content/portfolio.js'

const CONTEXT = 'https://schema.org'
const abs = (path) => `${SITE_URL}${path === '/' ? '/' : path}`

/* ── stable entity ids ────────────────────────────────────────────────────────────────── */
export const ORG_ID = `${SITE_URL}/#organization`
export const WEBSITE_ID = `${SITE_URL}/#website`
export const FOUNDER_ID = `${SITE_URL}/#founder`
/* The four core services each have ONE stable @id: the service page's own `#service` fragment. The homepage, /pricing, the service pages and the case studies all refer to that
   same id (G-02 in the Nov 2026 audit: the homepage used to point its Services at /pricing and left SaaS out). Package and add-on Services (Sprint, Organic Light, raw footage,
   custom packages) keep their `/pricing#service-<slug>` ids: they are Offers described on /pricing, separate from the service descriptions. */
export const SERVICE_PATHS = {
  ugc: PATHS.ugcVideoAgency,
  saas: PATHS.saasVideoProduction,
  spokesperson: PATHS.spokespersonVideoProduction,
  organic: PATHS.socialMediaVideoProduction,
}
export const serviceId = (slug) => (SERVICE_PATHS[slug] ? `${abs(SERVICE_PATHS[slug])}#service` : `${abs('/pricing')}#service-${slug}`)
export const pageId = (path) => `${abs(path)}#webpage`

/* A light reference to the Organization for pages that do not define the full entity (blog articles etc.). */
export const organizationRef = () => ({ '@type': 'Organization', '@id': ORG_ID, name: BRAND.name, url: SITE_URL })
export const websiteRef = () => ({ '@type': 'WebSite', '@id': WEBSITE_ID, name: BRAND.name, url: SITE_URL })

/* ── site-wide entities ───────────────────────────────────────────────────────────────── */
/* ONE Organization entity in every language: the same @id, name, url, logo, email and profiles; only the description is in the page's language (src/i18n/orgDescription.js, the same business
   description translated). The url carries the trailing slash of the home canonical (https://www.convrt.studio/), like WebSite.url. */
export function organizationNode(locale = 'en') {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: BRAND.name,
    alternateName: BRAND.shortName,
    url: `${SITE_URL}/`,
    description: ORG_DESCRIPTION[locale] ?? BRAND.description,
    // One sentence that says which entity this is and where its official website is (docs/brand-entity.md). The same @id, so every page and language describes the SAME organization.
    disambiguatingDescription: ORG_DISAMBIGUATION[locale] ?? ORG_DISAMBIGUATION.en,
    slogan: BRAND.motto,
    logo: { '@type': 'ImageObject', url: `${SITE_URL}${BRAND.logoPath}` },
    email: BRAND.contactEmail,
    sameAs: BRAND.socialProfiles,
    knowsLanguage: PRODUCTION_LANGUAGES.coreCodes,
    // What the studio produces: the four core services' own service types, already published on the service pages. Not a claim about expertise levels, awards or results.
    knowsAbout: CORE_SERVICES.map((s) => s.serviceType),
    // The public enquiry address already shown in the footer and on the Contact page.
    contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', email: BRAND.contactEmail },
    // The founder and the country of registration are described only once the About page that shows the same facts is published (markup must match visible content).
    ...(TRUST_PAGES_PUBLISHED
      ? { address: { '@type': 'PostalAddress', addressCountry: BRAND.country }, founder: { '@type': 'Person', '@id': FOUNDER_ID, name: BRAND.founder.name, jobTitle: BRAND.founder.jobTitle, sameAs: [BRAND.founder.linkedin] } }
      : {}),
  }
}

export function webSiteNode() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: BRAND.name,
    // The short form people and search engines also use for the site (Google's site-name guidance reads WebSite.name and alternateName).
    alternateName: [BRAND.shortName],
    description: BRAND.description,
    publisher: { '@id': ORG_ID },
    // ONE WebSite for all four language versions of www.convrt.studio, identical wherever it is emitted.
    inLanguage: ['en', 'es', 'fr-FR', 'ar'],
  }
}

/* ── breadcrumbs ──────────────────────────────────────────────────────────────────────── */
/* The real site hierarchy, by canonical URL. Only pages listed here get a BreadcrumbList.
   (/case-studies/* is not here: its parent /case-studies is a duplicate of /case-studies/graspo, so the case-study pages use a two-level trail, Home > the study, built by
   caseStudyGraph. Blog articles build their own trail in src/lib/blog/seo.js.) */
export const BREADCRUMB_TRAILS = {
  [PATHS.ugcVideoAgency]: [{ name: 'Home', path: '/' }, { name: 'UGC Video Agency', path: PATHS.ugcVideoAgency }],
  [PATHS.spokespersonVideoProduction]: [{ name: 'Home', path: '/' }, { name: 'Spokesperson Video Production', path: PATHS.spokespersonVideoProduction }],
  [PATHS.socialMediaVideoProduction]: [{ name: 'Home', path: '/' }, { name: 'Organic Social Video Production', path: PATHS.socialMediaVideoProduction }],
  [PATHS.saasVideoProduction]: [{ name: 'Home', path: '/' }, { name: 'SaaS & App Video Production', path: PATHS.saasVideoProduction }],
  [PATHS.showcase]: [{ name: 'Home', path: '/' }, { name: 'Creator Showcase', path: PATHS.showcase }],
}

export function breadcrumbNode(trail, id) {
  return {
    '@type': 'BreadcrumbList',
    ...(id ? { '@id': id } : {}),
    itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: abs(t.path) })),
  }
}

/* ── offers ───────────────────────────────────────────────────────────────────────────── */
const PACKAGES_URL = `${abs('/pricing')}#packages`

/* Recurring monthly fee: price PER MONTH, with the commitment terms in the description. Not a contract total. */
export function monthlyOffer(name, money, terms = COMMITMENT.summary) {
  return {
    '@type': 'Offer',
    name: `${name} (monthly)`,
    url: PACKAGES_URL,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: money.amount,
      priceCurrency: money.currency,
      valueAddedTaxIncluded: false,
      unitCode: 'MON',
      referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
    },
    description: `${formatMoney(money)} per month, excluding VAT. ${terms}`,
  }
}

/* One-off price: a single payment, in the currency published on the page. */
export function oneOffOffer(name, money) {
  return {
    '@type': 'Offer',
    name: `${name} (one-off)`,
    url: PACKAGES_URL,
    priceSpecification: {
      '@type': 'PriceSpecification',
      price: money.amount,
      priceCurrency: money.currency,
      valueAddedTaxIncluded: false,
    },
    description: `${formatMoney(money)} one-off, excluding VAT.`,
  }
}

/* Price per unit (here: per creative concept), a one-time add-on fee, not a recurring or total price. */
export function perUnitOffer(name, money, unit) {
  return {
    '@type': 'Offer',
    name: `${name} (per ${unit})`,
    url: PACKAGES_URL,
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      price: money.amount,
      priceCurrency: money.currency,
      valueAddedTaxIncluded: false,
      referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitText: unit },
    },
    description: `${formatMoney(money)} per ${unit}, excluding VAT.`,
  }
}

/* ── services ─────────────────────────────────────────────────────────────────────────── */
/* One core Service node, identical wherever it is emitted (the same @id always carries the same name, type and description). Service pages add their own Offers and relations on top. */
export function coreServiceNode(slug) {
  const s = CORE_SERVICES.find((x) => x.id === slug)
  return {
    '@type': 'Service',
    '@id': serviceId(slug),
    name: s.name,
    serviceType: s.serviceType,
    description: s.description,
    url: abs(SERVICE_PATHS[slug]),
    provider: { '@id': ORG_ID },
  }
}
export const coreServiceNodes = () => CORE_SERVICES.map((s) => coreServiceNode(s.id))

const usageLine = `${USAGE_RIGHTS.includedMonths} months of ${USAGE_RIGHTS.scope.toLowerCase()} usage rights`

function packageNodes() {
  const sprint = {
    '@type': 'Service',
    '@id': serviceId(SPRINT.id),
    name: SPRINT.name,
    serviceType: 'UGC and spokesperson video ad production',
    description: `${SPRINT.concepts} distinct creative concepts with ${SPRINT.variationsPerConcept} versions each (${adVersions(SPRINT.variations)}), full-service production in ${SPRINT.turnaroundBusinessDays} business days after concept and script approval, two rounds of revisions per concept and ${usageLine} included, with up to ${SPRINT.maxCreators} creators or spokespeople.`,
    provider: { '@id': ORG_ID },
    isRelatedTo: [{ '@id': serviceId('ugc') }, { '@id': serviceId('spokesperson') }],
    offers: [monthlyOffer(SPRINT.name, SPRINT.monthly), oneOffOffer(SPRINT.name, SPRINT.oneOff)],
  }
  const plus = {
    '@type': 'Service',
    '@id': serviceId(SPRINT_PLUS.id),
    name: SPRINT_PLUS.name,
    serviceType: 'UGC and spokesperson video ad production',
    description: `${SPRINT_PLUS.concepts} distinct creative concepts with ${SPRINT_PLUS.variationsPerConcept} versions each (${adVersions(SPRINT_PLUS.variations)}), full-service production in ${SPRINT_PLUS.turnaroundBusinessDays} business days after concept and script approval, two rounds of revisions per concept and ${usageLine} included, with up to ${SPRINT_PLUS.maxCreators} creators or spokespeople.`,
    provider: { '@id': ORG_ID },
    isRelatedTo: [{ '@id': serviceId('ugc') }, { '@id': serviceId('spokesperson') }],
    offers: [monthlyOffer(SPRINT_PLUS.name, SPRINT_PLUS.monthly), oneOffOffer(SPRINT_PLUS.name, SPRINT_PLUS.oneOff)],
  }
  const organic = [ORGANIC.light, ORGANIC.growth].map((p) => ({
    '@type': 'Service',
    '@id': serviceId(p.id),
    name: p.name,
    serviceType: 'Organic social media content production and management',
    description: `${p.cadence}, distributed across your selected platforms (${ORGANIC.platforms.slice(0, -1).join(', ')} and ${ORGANIC.platforms.at(-1)}). Includes ${ORGANIC.includedInBoth.map((x) => x.toLowerCase()).join(' and ')}; detailed community management scope is subject to the applicable agreement. ${ORGANIC_COMMITMENT.summary}`,
    provider: { '@id': ORG_ID },
    isRelatedTo: [{ '@id': serviceId('organic') }],
    offers: [monthlyOffer(p.name, p.monthly, `${ORGANIC_COMMITMENT.summary} ${ORGANIC_COMMITMENT.afterInitial}`)],
  }))
  /* Optional add-on only: never a raw-only or raw-instead-of-edited package. Priced per creative concept. */
  const rawFootage = {
    '@type': 'Service',
    '@id': serviceId(RAW_FOOTAGE.id),
    name: RAW_FOOTAGE.name,
    serviceType: 'Raw footage add-on for a finished video production package',
    description: `${RAW_FOOTAGE.policy} Raw footage is an optional add-on at ${formatMoney(RAW_FOOTAGE.price)} per ${RAW_FOOTAGE.per}.`,
    provider: { '@id': ORG_ID },
    isRelatedTo: [{ '@id': serviceId(SPRINT.id) }, { '@id': serviceId(SPRINT_PLUS.id) }],
    offers: [perUnitOffer(RAW_FOOTAGE.name, RAW_FOOTAGE.price, RAW_FOOTAGE.per)],
  }
  /* Custom packages: described, deliberately WITHOUT any Offer or price (scope, pricing and terms are agreed individually). */
  const custom = [
    { pkg: CUSTOM_PACKAGES.paid, name: 'Custom creative package', type: 'UGC and spokesperson video ad production', related: [serviceId('ugc'), serviceId('spokesperson')] },
    { pkg: CUSTOM_PACKAGES.organic, name: 'Custom organic content package', type: 'Organic social media content production and management', related: [serviceId('organic')] },
  ].map(({ pkg, name, type, related }) => ({
    '@type': 'Service',
    '@id': serviceId(pkg.id),
    name,
    serviceType: type,
    description: `${pkg.description} Possibilities include: ${pkg.features.join('; ')}. Final scope, pricing and commercial terms are agreed individually.`,
    provider: { '@id': ORG_ID },
    isRelatedTo: related.map((id) => ({ '@id': id })),
  }))
  return [sprint, plus, ...organic, rawFootage, ...custom]
}

/* ── FAQPage: generated from the exact Q&A the page renders ───────────────────────────── */
export function faqNode(items = PRICING_FAQ, id) {
  return {
    '@type': 'FAQPage',
    ...(id ? { '@id': id } : {}),
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: faqAnswerText(f) },
    })),
  }
}

/* ── page graphs ──────────────────────────────────────────────────────────────────────── */
const graph = (nodes) => ({ '@context': CONTEXT, '@graph': nodes })

/* Homepage: Organization + WebSite, the WebPage itself, the four core services (the same @ids and descriptions as on each service page and on /pricing, so each is one entity
   described in several places) and an FAQPage generated from the exact FAQ shown on the page (src/seo/homeFaq.js). No ratings, no
   addresses, no promised results; FAQPage is included for consistency with visible content, not as a promise of rich results. */
export function homeGraph({ title, description } = {}) {
  const url = abs('/')
  return graph([
    organizationNode(),
    webSiteNode(),
    {
      '@type': 'WebPage',
      '@id': pageId('/'),
      url,
      ...(title ? { name: title } : {}),
      ...(description ? { description } : {}),
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': ORG_ID },
      inLanguage: 'en',
    },
    ...coreServiceNodes(),
    {
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: HOME_FAQ.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: homeFaqText(f) },
      })),
    },
  ])
}

export function pricingGraph({ title, description }) {
  const url = abs('/pricing')
  // No BreadcrumbList: the pricing page shows no breadcrumb trail, and structured data must describe what the visitor can see (Phase 5 revision).
  return graph([
    organizationNode(),
    {
      '@type': 'WebPage',
      '@id': pageId('/pricing'),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': ORG_ID },
      inLanguage: 'en',
    },
    ...coreServiceNodes(),
    ...packageNodes(),
    faqNode(PRICING_FAQ, `${url}#faq`),
  ])
}

/* UGC service page (/ugc-video-agency). Everything here is on the visible page: the Service description, the Sprint and Sprint Plus
   prices (the same Offers as /pricing, built by the same functions from the same data) and the FAQ (generated from the exact Q&A
   the page renders). No ratings, reviews, addresses, awards, creator counts, service areas or promised results. FAQPage and Service
   markup are for consistency with visible content, not a promise of rich results or AI citations. */
export function ugcGraph({ title, description }) {
  const path = PATHS.ugcVideoAgency
  const url = abs(path)
  const trail = BREADCRUMB_TRAILS[path]
  return graph([
    organizationNode(),
    {
      '@type': 'WebPage',
      '@id': pageId(path),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': `${url}#service` },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en',
    },
    breadcrumbNode(trail, `${url}#breadcrumb`),
    {
      ...coreServiceNode('ugc'),
      isRelatedTo: [{ '@id': serviceId(SPRINT.id) }, { '@id': serviceId(SPRINT_PLUS.id) }],
      offers: [
        monthlyOffer(SPRINT.name, SPRINT.monthly),
        oneOffOffer(SPRINT.name, SPRINT.oneOff),
        monthlyOffer(SPRINT_PLUS.name, SPRINT_PLUS.monthly),
        oneOffOffer(SPRINT_PLUS.name, SPRINT_PLUS.oneOff),
      ],
    },
    faqNode(UGC_FAQ, `${url}#faq`),
  ])
}

/* Spokesperson service page (/spokesperson-video-production). Same shape as ugcGraph, with the differences that matter: the Service is the existing
   'spokesperson' core service (same @id as on /pricing), described from the business data, and it carries NO Offer: no spokesperson-specific price is
   published, and the package prices already live on /pricing (the Service is related to those packages, not priced here). The FAQPage is generated from the
   exact Q&A the page renders. No ratings, reviews, addresses, awards, presenter counts, service areas, results or VideoObject. */
export function spokespersonGraph({ title, description }) {
  const path = PATHS.spokespersonVideoProduction
  const url = abs(path)
  const trail = BREADCRUMB_TRAILS[path]
  return graph([
    organizationNode(),
    {
      '@type': 'WebPage',
      '@id': pageId(path),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': `${url}#service` },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en',
    },
    breadcrumbNode(trail, `${url}#breadcrumb`),
    {
      ...coreServiceNode('spokesperson'),
      isRelatedTo: [{ '@id': serviceId(SPRINT.id) }, { '@id': serviceId(SPRINT_PLUS.id) }, { '@id': serviceId(CUSTOM_PACKAGES.paid.id) }],
    },
    faqNode(SPOKESPERSON_FAQ, `${url}#faq`),
  ])
}

/* SaaS service page (/saas-video-production). Same shape as spokespersonGraph. CONVRT lists "SaaS and app video production" under its additional expertise, not as a priced core service, so
   this Service has its own @id on the page and is related to the services and the custom package that already exist on /pricing (SaaS and app demos and explainers are scoped as custom
   packages). It carries NO Offer: no SaaS-specific price is published. The FAQPage is generated from the exact Q&A the page renders. No ratings, reviews, addresses, awards,
   results, client names or VideoObject. */
export function saasGraph({ title, description }) {
  const path = PATHS.saasVideoProduction
  const url = abs(path)
  const trail = BREADCRUMB_TRAILS[path]
  return graph([
    organizationNode(),
    {
      '@type': 'WebPage',
      '@id': pageId(path),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': `${url}#service` },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en',
    },
    breadcrumbNode(trail, `${url}#breadcrumb`),
    {
      ...coreServiceNode('saas'),
      audience: { '@type': 'Audience', audienceType: 'SaaS, software, web app and mobile app companies' },
      isRelatedTo: [{ '@id': serviceId('ugc') }, { '@id': serviceId('spokesperson') }, { '@id': serviceId(CUSTOM_PACKAGES.paid.id) }],
    },
    faqNode(SAAS_FAQ, `${url}#faq`),
  ])
}

/* Organic Social service page (/social-media-video-production). The Service is the existing 'organic' core service (same @id as on /pricing), described from the business data.
   Its Offers are Organic Light and Organic Growth, built by the same monthlyOffer function and from the same data as on /pricing and shown as the two package cards on the page.
   The FAQPage is generated from the exact Q&A the page renders. No ratings, reviews, addresses, awards, results, post counts beyond the published cadence, or VideoObject. */
export function organicSocialGraph({ title, description }) {
  const path = PATHS.socialMediaVideoProduction
  const url = abs(path)
  const trail = BREADCRUMB_TRAILS[path]
  return graph([
    organizationNode(),
    {
      '@type': 'WebPage',
      '@id': pageId(path),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': `${url}#service` },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en',
    },
    breadcrumbNode(trail, `${url}#breadcrumb`),
    {
      ...coreServiceNode('organic'),
      isRelatedTo: [{ '@id': serviceId(ORGANIC.light.id) }, { '@id': serviceId(ORGANIC.growth.id) }, { '@id': serviceId(CUSTOM_PACKAGES.organic.id) }],
      offers: [ORGANIC.light, ORGANIC.growth].map((p) => monthlyOffer(p.name, p.monthly, `${ORGANIC_COMMITMENT.summary} ${ORGANIC_COMMITMENT.afterInitial}`)),
    },
    faqNode(ORGANIC_SOCIAL_FAQ, `${url}#faq`),
  ])
}

/* Case studies (/case-studies/graspo, /case-studies/elyon). A WebPage about the client work, its breadcrumb and the CONVRT service it is an example of. Everything is on the visible page:
   the client name, the page title and description and the service the page links to. Deliberately NOT emitted: Article (no author or publication date exists to support it), Review or
   Rating (testimonials are not reviews), any result figure beyond the page text, awards or VideoObject. `/case-studies` is a duplicate of Graspo and uses Graspo's markup. */
export const CASE_STUDY_SCHEMA = {
  [PATHS.caseStudyGraspo]: { client: 'Graspo', service: 'organic', trail: 'Graspo case study' },
  [PATHS.caseStudyElyon]: { client: 'Elyon Dubai', service: 'ugc', trail: 'Elyon Dubai case study' },
}
export function caseStudyGraph(path, { title, description }) {
  const url = abs(path)
  const cs = CASE_STUDY_SCHEMA[path]
  return graph([
    organizationNode(),
    {
      '@type': 'WebPage',
      '@id': pageId(path),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      publisher: { '@id': ORG_ID },
      about: { '@type': 'Organization', name: cs.client },
      mentions: { '@id': serviceId(cs.service) },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en',
    },
    breadcrumbNode([{ name: 'Home', path: '/' }, { name: cs.trail, path }], `${url}#breadcrumb`),
    coreServiceNode(cs.service),
  ])
}

/* One VideoObject for an approved portfolio video, or undefined. Only a video with a real, verified uploadDate gets one (Google requires
   it, and the site must not invent it): the data file's `uploadDate` is the opt-in. Never emitted for anything that is not displayable. */
export function videoObjectNode(item) {
  if (!isDisplayable(item) || !item.uploadDate) return undefined
  const cf = item.source.cloudflareId
  const thumb = posterUrl(item)
  return {
    '@type': 'VideoObject',
    '@id': `${abs(PATHS.showcase)}#video-${item.id}`,
    name: titleOf(item),
    description: item.description ?? item.caption,
    thumbnailUrl: [thumb.startsWith('http') ? thumb : abs(thumb)],
    uploadDate: item.uploadDate,
    ...(item.languages?.length ? { inLanguage: item.languages[0] } : {}),
    ...(cf ? { contentUrl: hlsUrl(item), embedUrl: streamIframe(cf) } : { contentUrl: abs(item.source.mp4) }),
    // CONVRT is named as the producer ONLY when the data says the video was produced through CONVRT. Independent creator examples are never
    // attributed to CONVRT, and a video with unknown production gets no producer at all.
    ...(item.production === 'convrt' ? { producer: { '@id': ORG_ID } } : {}),
  }
}

/* /creator-showcase: a CollectionPage + its breadcrumb, plus VideoObject markup only for the videos that qualify (see videoObjectNode). With
   no verified videos there is no video markup at all, never a placeholder. */
export function ourWorkGraph({ title, description }) {
  const path = PATHS.showcase
  const url = abs(path)
  const videos = selectOurWork().map(videoObjectNode).filter(Boolean)
  return graph([
    organizationNode(),
    {
      '@type': 'CollectionPage',
      '@id': pageId(path),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      publisher: { '@id': ORG_ID },
      breadcrumb: { '@id': `${url}#breadcrumb` },
      inLanguage: 'en',
      ...(videos.length ? { hasPart: videos.map((v) => ({ '@id': v['@id'] })) } : {}),
    },
    breadcrumbNode(BREADCRUMB_TRAILS[path], `${url}#breadcrumb`),
    ...videos,
  ])
}

/* About / Contact / Privacy / Terms: the Organization, the page (typed AboutPage or ContactPage where that is accurate) and its breadcrumb. Nothing is claimed
   beyond what the page text says. */
/* Trails for the trust pages live apart from BREADCRUMB_TRAILS (which the service-page tests pin key by key). */
const TRUST_TRAILS = {
  [PATHS.about]: [{ name: 'Home', path: '/' }, { name: 'About CONVRT', path: PATHS.about }],
  [PATHS.press]: [{ name: 'Home', path: '/' }, { name: 'Company facts & press', path: PATHS.press }],
  [PATHS.contact]: [{ name: 'Home', path: '/' }, { name: 'Contact', path: PATHS.contact }],
  [PATHS.privacy]: [{ name: 'Home', path: '/' }, { name: 'Privacy Policy', path: PATHS.privacy }],
  [PATHS.terms]: [{ name: 'Home', path: '/' }, { name: 'Terms and Conditions', path: PATHS.terms }],
  [PATHS.legalNotice]: [{ name: 'Home', path: '/' }, { name: 'Legal Notice', path: PATHS.legalNotice }],
}
const TRUST_PAGE_TYPE = { [PATHS.about]: 'AboutPage', [PATHS.contact]: 'ContactPage' }
/* Pages whose WebPage is `about` the Organization: About, and the company-facts page (docs/brand-entity.md). */
const ABOUT_THE_ORG = new Set([PATHS.about, PATHS.press])
/* About and Contact show no visible breadcrumb trail, so they carry no BreadcrumbList (Phase 5 revision); the legal pages keep theirs because the trail is on the page. */
const TRUST_PAGES_WITH_TRAIL = new Set([PATHS.privacy, PATHS.terms, PATHS.legalNotice])
export function trustGraph(path, { title, description }) {
  const url = abs(path)
  const hasTrail = TRUST_PAGES_WITH_TRAIL.has(path)
  return graph([
    organizationNode(),
    {
      '@type': TRUST_PAGE_TYPE[path] ?? 'WebPage',
      '@id': pageId(path),
      url,
      name: title,
      description,
      isPartOf: { '@id': WEBSITE_ID },
      ...(ABOUT_THE_ORG.has(path) ? { about: { '@id': ORG_ID } } : {}),
      ...(hasTrail ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
      inLanguage: 'en',
    },
    ...(hasTrail ? [breadcrumbNode(TRUST_TRAILS[path], `${url}#breadcrumb`)] : []),
  ])
}

/* The JSON-LD for a route, or undefined when the route has none. `seo` is the route's SITE_SEO entry. */
export function jsonLdFor(path, seo = {}) {
  if (path === '/') return homeGraph(seo)
  if (path === '/pricing') return pricingGraph(seo)
  if (path === PATHS.ugcVideoAgency) return ugcGraph(seo)
  if (path === PATHS.spokespersonVideoProduction) return spokespersonGraph(seo)
  if (path === PATHS.socialMediaVideoProduction) return organicSocialGraph(seo)
  if (path === PATHS.saasVideoProduction) return saasGraph(seo)
  if (path === PATHS.showcase) return ourWorkGraph(seo)
  if (CASE_STUDY_SCHEMA[path]) return caseStudyGraph(path, seo)
  if ([PATHS.about, PATHS.press, PATHS.contact, PATHS.privacy, PATHS.terms, PATHS.legalNotice].includes(path)) return trustGraph(path, seo)
  return undefined
}
