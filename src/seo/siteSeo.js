/* SINGLE SOURCE OF TRUTH for page-level SEO: title, description, canonical, robots, social copy.

   Used by:
   • every page component, via pageHead(path) → useDocumentHead(...) (runtime <head>)
   • src/lib/seo/sitemap.js (which URLs go in sitemap.xml)
   • tests/seo.test.mjs (consistency guards)
   • src/seo/structuredData.js: JSON-LD per route (Organization/WebSite on '/', the pricing graph on '/pricing').

   Rules
   • Copy is exactly what each page used before this file existed. Changing wording is a copy
     decision, not an SEO-plumbing one.
   • Indexing for the four offer pages follows the *_INDEXABLE flags in config.js. Flip a flag
     and the page's robots tag AND its sitemap entry change together.
   • `canonicalPath` marks a URL that is a duplicate of another: /case-studies renders the default
     study, so it canonicalises to /case-studies/graspo and is not listed in the sitemap.
   • The blog (/blog, /blog/<slug>) has its own head helpers in src/lib/blog/seo.js.
   • '/' is the static <head> in index.html (the homepage has no component calling the hook). Its entry
     here exists so a test can prove the two never drift apart. */

import {
  SITE_URL, OG_IMAGE, OFFER_PATHS, PROJECT_APPLICATION_PATH, REFERRALS_PATH,
  ROADMAP_INDEXABLE, FREE_HOOKS_INDEXABLE, RISK_FREE_INDEXABLE, REFERRALS_INDEXABLE,
  ABOUT_PATH, PRESS_PATH, CONTACT_PATH, PRIVACY_PATH, TERMS_PATH, LEGAL_NOTICE_PATH, TRUST_PAGES_PUBLISHED,
} from '../config.js'
import { jsonLdFor } from './structuredData.js'
import { PATHS } from '../routes.js'
import { formatMoney, SPRINT, USAGE_RIGHTS } from './businessKnowledge.js'
import { currentLocale } from '../i18n/locale.js'
import { DEFAULT_LOCALE } from '../i18n/locales.js'
import { alternatesFor, localizedHead } from '../i18n/seo.js'
import { localizedJsonLd } from '../i18n/structuredData.js'
import { selectOurWork, selectSpokespersonHero, selectSpokespersonGallery, selectOrganicHero, selectOrganicGallery, selectSaasHero, selectSaasGallery, ENGLISH_LIBRARY } from '../content/portfolio.js'

export const SITE_SEO = {
  '/': {
    title: 'Performance Creative Agency | CONVRT Studio',
    description:
      'CONVRT Studio (convrt.studio) is a founder-led creative studio producing human-led UGC ads, spokesperson videos, SaaS and app videos and organic social video.',
    ogTitle: 'CONVRT Studio — Performance creatives that convert.',
    ogDescription:
      'UGC ads, spokesperson videos, organic social content, and creative strategy — built to stop the scroll and drive action.',
    indexable: true,
  },
  '/pricing': {
    title: 'UGC & Video Production Pricing | CONVRT Studio',
    description:
      "Explore CONVRT Studio's UGC, video ad and social media production packages, with clear pricing, creative deliverables, usage rights and revision policies.",
    indexable: true,
  },
  [PATHS.ugcVideoAgency]: {
    title: 'UGC Agency | Human-Led Ads for Paid Social | CONVRT Studio',
    // The price and usage period come from the business data, so the description can never disagree with the page.
    description: `UGC agency for paid social: human-led, multilingual UGC ads from concept to edit. Packages from ${formatMoney(SPRINT.monthly)}/month, with ${USAGE_RIGHTS.includedMonths} months of worldwide usage rights included.`,
    ogTitle: 'CONVRT Studio: UGC Ads Built for Paid Social',
    ogDescription: 'Creator-led UGC video ads, produced end to end, with transparent pricing and usage rights.',
    indexable: true,
  },
  [PATHS.spokespersonVideoProduction]: {
    title: 'Spokesperson Video Production Services | CONVRT Studio',
    description:
      'Professional spokesperson videos featuring real human presenters. Multilingual video production for websites, product demos, apps and paid advertising.',
    ogTitle: 'CONVRT Studio: Professional Spokesperson Video Production',
    ogDescription: 'Human-led, multilingual spokesperson videos for websites, product demos, apps and paid advertising, from script to finished edit.',
    // Indexable (and in the sitemap) once at least one spokesperson video is approved for this page, so the page is not promoted to search while
    // its showcase is still empty. It flips by itself when the first approved spokesperson video is added to src/content/portfolio.js.
    indexable: selectSpokespersonHero(ENGLISH_LIBRARY).length + selectSpokespersonGallery(ENGLISH_LIBRARY).length > 0,
  },
  [PATHS.socialMediaVideoProduction]: {
    title: 'Social Media Video Production | Short-Form | CONVRT Studio',
    description:
      'Organic social media video production: human-led short-form video, from strategy to publishing and community management on Instagram, TikTok and Facebook.',
    ogTitle: 'CONVRT Studio: Organic Social Video Production & Management',
    ogDescription: 'Human-led short-form videos for organic social media, from content strategy and scripting to filming, editing, posting and community management.',
    // Indexable (and in the sitemap) once at least one approved organic video exists for this page, so the page is not promoted to search while its showcase is still
    // empty. It flips by itself when the first approved organic video is added to src/content/portfolio.js (same rule as the spokesperson page and /our-work).
    indexable: selectOrganicHero(ENGLISH_LIBRARY).length + selectOrganicGallery(ENGLISH_LIBRARY).length > 0,
  },
  [PATHS.saasVideoProduction]: {
    title: 'SaaS & App Video Production | Explainers | CONVRT Studio',
    description:
      'Video production for SaaS and app brands: human-led explainers, product demos, animated videos and performance-driven ads, from concept to delivery.',
    ogTitle: 'CONVRT Studio: SaaS & App Video Production for Software and App Brands',
    ogDescription: 'Explainers, product demos, animated videos and video ads for SaaS, software and app companies, with strategy, scripting, presenters, motion graphics and editing in one place.',
    // Indexable (and in the sitemap) once at least one approved SaaS video exists for this page, so the page is not promoted to search while its showcase is still empty.
    // It flips by itself when the first approved SaaS video is added to src/content/portfolio.js (same rule as the Spokesperson and Organic Social pages and /our-work).
    indexable: selectSaasHero(ENGLISH_LIBRARY).length + selectSaasGallery(ENGLISH_LIBRARY).length > 0,
  },
  [PATHS.showcase]: {
    title: 'Creator Showcase | UGC Video Examples | CONVRT Studio',
    description:
      'Explore UGC video examples from independent creators across e-commerce, SaaS, services and other industries. Discover different styles and creative approaches.',
    ogTitle: 'CONVRT Studio Creator Showcase: UGC Video Examples',
    ogDescription: 'Explore real creator videos across e-commerce, SaaS, services and more. Examples from independent creators.',
    // Indexable (and in the sitemap) only while at least one video is approved for the portfolio, so an empty library is never promoted to search.
    indexable: selectOurWork(ENGLISH_LIBRARY).length > 0,
  },
  '/case-studies/graspo': {
    title: 'Graspo Case Study: 10.7M Organic Views | CONVRT Studio',
    description:
      'How we built Graspo’s Arabic-first organic social presence: 10.7M organic views, 3.4M accounts reached and 75 unique inbound leads, January to June 2026.',
    ogTitle: 'Graspo × CONVRT Studio, From Printing Expertise to 10.7M Organic Views and Qualified MENA Demand',
    ogDescription:
      'A social media content management case study: how Arabic-first strategy, production and inbound handling turned Graspo into a recognized name across Saudi Arabia, Iraq, Morocco, Egypt and the wider MENA region.',
    indexable: true,
  },
  '/case-studies/elyon': {
    title: 'Elyon Dubai Case Study: Fragrance Ads | CONVRT Studio',
    description:
      'How CONVRT Studio built a repeatable creator-led ad system for Elyon Dubai: 160+ creatives, street interviews, and one video with a client-reported 5.28x ROAS.',
    ogTitle: 'Elyon Dubai × CONVRT Studio, Performance Creative for a Luxury Fragrance Brand',
    ogDescription:
      'Creator-led ads, street interviews and continuous creative testing turned into measurable purchases and ROAS for Elyon Dubai.',
    indexable: true,
  },
  // Same content as /case-studies/graspo (the default study): a duplicate, so it points at the original.
  '/case-studies': { canonicalPath: '/case-studies/graspo', indexable: true },
  // Paid-acquisition landing page, intentionally outside organic search (see ScalePage.jsx).
  '/scale': {
    title: 'Free Creative Growth Roadmap | CONVRT Studio Performance Creative Studio',
    description:
      'CONVRT Studio is a performance creative partner for growth teams running paid social. Founder-led, agency-grade, built around testing. Start with a free Creative Growth Roadmap.',
    robots: 'noindex, follow',
    indexable: false,
  },
  [OFFER_PATHS.roadmap]: {
    title: 'Free Creative Growth Roadmap | 5 Custom Ad Concepts | CONVRT Studio',
    description:
      'Apply for five personalized ad concepts tailored to your brand. Get creative angles, hooks, and testing recommendations from CONVRT Studio.',
    indexable: ROADMAP_INDEXABLE,
  },
  // The purchase-intent package application: a conversion utility, not a search landing page. noindex (meta robots + X-Robots-Tag in vercel.json), never in the sitemap, never blocked in robots.txt
  // (a crawler must be able to read the directive). Canonical = the clean URL, so ?package=…&billing=… never creates an indexable duplicate.
  [PROJECT_APPLICATION_PATH]: {
    title: 'Project Application | CONVRT Studio',
    description: 'Apply for a CONVRT Studio production package. Tell us about your brand and your project and we will review your application and get back to you with the next steps.',
    robots: 'noindex, follow',
    indexable: false,
  },
  [OFFER_PATHS.hooks]: {
    title: '10 Free Ad Hooks for SaaS & E-commerce | CONVRT Studio',
    description:
      'Get 10 ready-to-adapt advertising hooks for your industry — verbal, visual and on-screen text — delivered free by email from CONVRT Studio.',
    indexable: FREE_HOOKS_INDEXABLE,
  },
  [OFFER_PATHS.riskFree]: {
    title: '1 Free Video Production | Try CONVRT Studio Risk Free',
    description:
      'Apply for one free video ad produced by CONVRT Studio, plus two bonus hook variations. Try CONVRT Studio risk free and see if you qualify.',
    indexable: RISK_FREE_INDEXABLE,
  },
  // Trust and legal pages. DRAFT until TRUST_PAGES_PUBLISHED (src/config.js): noindex and out of the sitemap. The owner's approved target state AFTER legal
  // approval is that all four are public and indexable (self-referencing canonical, sitemap, footer links), so one flag controls all four; there is no
  // separate permanent noindex for Privacy and Terms any more.
  [ABOUT_PATH]: {
    title: 'About CONVRT Studio | Creative Video Production Studio',
    description:
      'CONVRT Studio is a founder-led creative studio producing UGC, SaaS and app, spokesperson and organic social videos in English, Spanish, French and Arabic.',
    indexable: TRUST_PAGES_PUBLISHED,
  },
  // Company facts and press information (docs/brand-entity.md): the one place that states who CONVRT Studio is and which website and profiles are official. Indexable with the other trust pages.
  [PRESS_PATH]: {
    title: 'Company Facts & Press Information | CONVRT Studio',
    description:
      'Official name, website, services, languages, founder and verified profiles of CONVRT Studio, a founder-led creative video production studio at convrt.studio.',
    indexable: TRUST_PAGES_PUBLISHED,
  },
  [CONTACT_PATH]: {
    title: 'Contact CONVRT Studio | Tell Us About Your Project',
    description:
      'Tell CONVRT Studio about your project: UGC videos, spokesperson ads, organic social video or a long-term creative partnership. Send an inquiry or email us.',
    indexable: TRUST_PAGES_PUBLISHED,
  },
  [PRIVACY_PATH]: {
    title: 'Privacy Policy | CONVRT Studio',
    description: 'How CONVRT Studio collects, uses and protects personal information on convrt.studio, and how to control cookies and your data.',
    ...(TRUST_PAGES_PUBLISHED ? {} : { robots: 'noindex, follow' }),
    indexable: TRUST_PAGES_PUBLISHED,
  },
  [TERMS_PATH]: {
    title: 'Terms and Conditions | CONVRT Studio',
    description: 'Terms for using the CONVRT Studio website and its free offers, the legal notice, and how paid services are agreed. For businesses.',
    ...(TRUST_PAGES_PUBLISHED ? {} : { robots: 'noindex, follow' }),
    indexable: TRUST_PAGES_PUBLISHED,
  },
  [LEGAL_NOTICE_PATH]: {
    title: 'Legal Notice | CONVRT Studio',
    description: 'Who operates convrt.studio: the operator, tax ID, postal address and contact details required by Spanish law, plus how the website may be used.',
    ...(TRUST_PAGES_PUBLISHED ? {} : { robots: 'noindex, follow' }),
    indexable: TRUST_PAGES_PUBLISHED,
  },
  [REFERRALS_PATH]: {
    title: 'CONVRT Studio Referral Partner Program | Earn Rewards for Introductions',
    description:
      'Refer SaaS and e-commerce brands to CONVRT Studio, earn rewards for successful introductions, and give your connections an exclusive creative upgrade.',
    indexable: REFERRALS_INDEXABLE,
  },
}

export const urlFor = (path) => `${SITE_URL}${path === '/' ? '/' : path}`

/* The canonical path for a route: itself, unless it is a registered duplicate. */
export const canonicalPathFor = (path) => SITE_SEO[path]?.canonicalPath ?? path

/* Arguments for useDocumentHead(...) for a route. Throws on an unknown path so a typo can't ship.
   `path` is always the ENGLISH (base) path; `locale` defaults to the locale of the page being rendered (from the URL), so every page component keeps calling
   pageHead(PATH) and gets its own language's head. English pages that have a live translation also carry the reciprocal hreflang set. */
export function pageHead(path, locale = currentLocale()) {
  const e = SITE_SEO[path]
  if (!e || e.canonicalPath) throw new Error(`pageHead: no head entry for "${path}"`)
  if (locale !== DEFAULT_LOCALE) return localizedHead({ basePath: path, locale, enEntry: e, jsonLd: localizedJsonLd(locale, path, e) })
  const alternates = alternatesFor(path, e)
  return {
    title: e.title,
    description: e.description,
    url: urlFor(path),
    image: OG_IMAGE.url,
    imageAlt: OG_IMAGE.alt,
    imageWidth: OG_IMAGE.width,
    imageHeight: OG_IMAGE.height,
    ...(e.ogTitle ? { ogTitle: e.ogTitle } : {}),
    ...(e.ogDescription ? { ogDescription: e.ogDescription } : {}),
    ...(e.robots ? { robots: e.robots } : { noindex: !e.indexable }),
    ...(alternates.length ? { alternates } : {}),
    // Structured data lives next to the head so the static HTML and the client hook always carry the same JSON-LD.
    ...jsonLdParam(path, e),
  }
}

function jsonLdParam(path, entry) {
  const jsonLd = jsonLdFor(path, entry)
  return jsonLd ? { jsonLd } : {}
}

/* Routes that belong in sitemap.xml: indexable AND their own canonical. */
export const sitemapRoutes = () =>
  Object.entries(SITE_SEO)
    .filter(([path, e]) => e.indexable && canonicalPathFor(path) === path)
    .map(([path]) => path)
