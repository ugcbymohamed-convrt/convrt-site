import { Suspense, useEffect } from 'react'
import { lazyPage, loaderOf } from './lib/routes/lazyPage.js'
import Nav from './components/Nav.jsx'
import Hero from './components/Hero.jsx'
import Credibility from './components/Credibility.jsx'
import CaseStudies from './components/CaseStudies.jsx'
import CreatorsShowcase from './components/CreatorsShowcase.jsx'
import Services from './components/Services.jsx'
import HowItWorks from './components/HowItWorks.jsx'
import Testimonials from './components/Testimonials.jsx'
import FreeVideoOffer from './components/FreeVideoOffer.jsx'
import IndustryShowcase from './components/home/IndustryShowcase.jsx'
import CompanyDefinition from './components/home/CompanyDefinition.jsx'
import ClientReviews from './components/home/ClientReviews.jsx'
import FAQ from './components/FAQ.jsx'
import FinalCTA from './components/FinalCTA.jsx'
import Footer from './components/Footer.jsx'
import SectionDivider from './components/SectionDivider.jsx'
import { BLOG_PATH, REFERRALS_PATH } from './config.js'
import { PATHS, PRIVATE_PATHS } from './routes.js'
import { scrollToHash } from './lib/scroll.js'
import { parsePath } from './i18n/paths.js'
import { currentLocale } from './i18n/locale.js'
import { hasTranslation } from './i18n/registry.js'
import { BUILT_LOCALES } from './i18n/locales.js'

/* Route-level code splitting: every non-home page is its own chunk, fetched only when
   that URL is opened, so the homepage no longer downloads (or parses) the roadmap,
   hooks, risk-free, case-study, pricing and /scale code. */
/* The English homepage's creator carousel sits far below the fold: its code is a separate chunk (it is still rendered into the static HTML at build time, and the browser fetches the chunk only to hydrate it). */
const HomeCreators = lazyPage(() => import('./components/home/HomeCreators.jsx'))
const CreativeTestingSprintPage = lazyPage(() => import('./CreativeTestingSprintPage.jsx'))
const UgcVideoAgencyPage = lazyPage(() => import('./UgcVideoAgencyPage.jsx'))
const SpokespersonVideoPage = lazyPage(() => import('./SpokespersonVideoPage.jsx'))
const OrganicSocialVideoPage = lazyPage(() => import('./OrganicSocialVideoPage.jsx'))
const SaasVideoPage = lazyPage(() => import('./SaasVideoPage.jsx'))
const OurWorkPage = lazyPage(() => import('./OurWorkPage.jsx'))
const CaseStudiesPage = lazyPage(() => import('./CaseStudiesPage.jsx'))
const ScalePage = lazyPage(() => import('./ScalePage.jsx'))
const RoadmapPage = lazyPage(() => import('./RoadmapPage.jsx'))
const FreeHooksPage = lazyPage(() => import('./FreeHooksPage.jsx'))
const RiskFreePage = lazyPage(() => import('./RiskFreePage.jsx'))
const ProjectApplicationPage = lazyPage(() => import('./ProjectApplicationPage.jsx'))
const ReferralsPage = lazyPage(() => import('./ReferralsPage.jsx'))
const BlogPage = lazyPage(() => import('./BlogPage.jsx'))
const TrustPage = lazyPage(() => import('./TrustPage.jsx'))
const AboutPage = lazyPage(() => import('./AboutPage.jsx'))
const PressPage = lazyPage(() => import('./PressPage.jsx'))
const ContactPage = lazyPage(() => import('./components/contact/ContactPage.jsx'))
const BlogArticlePage = lazyPage(() => import('./BlogArticlePage.jsx'))
const NotFoundPage = lazyPage(() => import('./NotFoundPage.jsx'))
// Private, invitation-only creator pages (see PRIVATE_PATHS in src/routes.js). Standalone: no Nav, no Footer.
const CreatorOnboardingPage = lazyPage(() => import('./CreatorOnboardingPage.jsx'))
const CreatorLegalPage = lazyPage(() => import('./CreatorLegalPage.jsx'))
const CreatorAdminPage = lazyPage(() => import('./CreatorAdminPage.jsx'))

/* Every path here must also be listed in src/routes.js (tests enforce it): the build writes a real
   HTML file per listed path, and the host answers any other URL with HTTP 404. */
const ROUTES = {
  [PATHS.pricing]: CreativeTestingSprintPage,
  // UGC service page (SEO phase 2).
  [PATHS.ugcVideoAgency]: UgcVideoAgencyPage,
  // Spokesperson service page: the same architecture as the UGC page, with its own content and its own videos.
  [PATHS.spokespersonVideoProduction]: SpokespersonVideoPage,
  // Organic Social service page: the same architecture, with its own content and its own videos.
  [PATHS.socialMediaVideoProduction]: OrganicSocialVideoPage,
  // SaaS service page: the same architecture, with its own content, its own visuals and its own videos.
  [PATHS.saasVideoProduction]: SaasVideoPage,
  // Creator Showcase (route stays /creator-showcase): the filterable video library (src/content/portfolio.js).
  [PATHS.showcase]: OurWorkPage,
  [PATHS.caseStudies]: CaseStudiesPage,
  [PATHS.caseStudyGraspo]: CaseStudiesPage,
  [PATHS.caseStudyElyon]: CaseStudiesPage,
  // Paid-acquisition landing page. Intentionally not linked from Nav/Footer/Sitemap — see ScalePage.jsx.
  [PATHS.scale]: ScalePage,
  // Homepage offer destinations.
  [PATHS.roadmap]: RoadmapPage,
  [PATHS.hooks]: FreeHooksPage,
  [PATHS.riskFree]: RiskFreePage,
  // Purchase-intent package application (noindex, not in the sitemap): see ProjectApplicationPage.jsx.
  [PATHS.projectApplication]: ProjectApplicationPage,
  // Referral Partner Program. Linked from the footer only (not the main nav).
  [REFERRALS_PATH]: ReferralsPage,
  // The Blog index. Individual articles live at /blog/<slug> (see resolvePage).
  [PATHS.blog]: BlogPage,
  // About (English: the text page in src/content/trustPages.js; Spanish, French, Arabic: the premium page in src/AboutPage.jsx) and Contact (one redesigned page for all four languages, src/components/contact/ContactPage.jsx).
  // Privacy Policy, Terms and Conditions and Legal Notice: one reading template (src/TrustPage.jsx), English text in src/content/trustPages.js and the Spanish/French/Arabic translations in src/content/legal/.
  [PATHS.about]: AboutPage,
  // Company facts and press information, in all four languages (docs/brand-entity.md).
  [PATHS.press]: PressPage,
  [PATHS.contact]: ContactPage,
  [PATHS.privacy]: TrustPage,
  [PATHS.terms]: TrustPage,
  [PATHS.legalNotice]: TrustPage,
}

const PRIVATE_ROUTES = {
  [PRIVATE_PATHS.creatorOnboarding]: CreatorOnboardingPage,
  [PRIVATE_PATHS.creatorAgreement]: CreatorLegalPage,
  [PRIVATE_PATHS.creatorPrivacy]: CreatorLegalPage,
  [PRIVATE_PATHS.creatorAdmin]: CreatorAdminPage,
}

/* /blog/<slug> → the article template (the host only serves published slugs; anything else is a
   404 whose page shows the article template's own not-found state). Any other unknown path →
   null, which renders NotFoundPage — never the homepage. */
function resolvePage(path) {
  if (ROUTES[path]) return ROUTES[path]
  if (path.startsWith(`${BLOG_PATH}/`)) return BlogArticlePage
  return null
}

function HomePage() {
  /* Homepage narrative (design review, Nov 2026): credibility → client work (one connected block, no divider between them) → services → process → creators → reviews → conversion.
     ENGLISH, ARABIC and FRENCH carry all of it (Arabic: owner brief 2026-11-23, the same components with Arabic data; the French stage has one client on three landscape videos, hero offers like English);
     SPANISH uses the same client-work stage and review section with its own two groups and its own creators section. */
  const locale = currentLocale()
  const en = locale === 'en' || locale === 'ar' // the English composition, with Arabic data for ar
  const full = en || locale === 'es' || locale === 'fr' // the English homepage composition (Spanish and French: own videos, own copy)
  const creators = en || locale === 'fr' // the English creator carousel
  return (
    <>
      <Hero />
      <Credibility />
      {/* English, Spanish and French share the same client-work composition (founder experience + rotary stage); Spanish and French feed it their own videos (src/content/homeShowcase.js, src/i18n/fr/showcase.js). */}
      {full ? <IndustryShowcase /> : (<><SectionDivider /><CaseStudies /></>)}
      <SectionDivider />
      {/* "What is CONVRT Studio?": the plain-HTML company definition (docs/brand-entity.md), every language. */}
      <CompanyDefinition />
      <SectionDivider />
      <Services />
      <SectionDivider />
      {/* The secondary free-video offer: only where the hero does not carry it (Spanish and the languages without the redesign). */}
      {!en && locale !== 'fr' && (<><FreeVideoOffer /><SectionDivider /></>)}
      <HowItWorks />
      {/* The creator carousel draws its own leading divider. */}
      {creators && <><Suspense fallback={<div aria-hidden="true" className="min-h-[760px]" />}><HomeCreators /></Suspense><SectionDivider /></>}
      {!creators && <><CreatorsShowcase /><SectionDivider /></>}
      {full ? <ClientReviews /> : <Testimonials />}
      <SectionDivider />
      <FinalCTA attributed={locale === 'ar'} />
      <SectionDivider />
      <FAQ />
    </>
  )
}

/* Renders nothing. Mounted next to the page inside <Suspense>, so it runs only once the
   page's DOM exists, and honors `/page#section` URLs that the browser can't resolve
   itself because the content is rendered client-side. */
function HashScroller() {
  useEffect(() => { scrollToHash() }, [])
  return null
}

/* Reserves a screen of height while a route chunk loads, so the footer never jumps. */
const PageFallback = <div className="min-h-[100svh]" aria-hidden="true" />

/* Which page this URL renders. One function for the app AND for src/main.jsx's pre-hydration chunk loading, so the two can never disagree. */
function resolveRoute(rawPath) {
  // /es/pricing → locale 'es', path '/pricing' (the English base path every route above is keyed by). A page that does not exist in the requested
  // language (or a language that is not built yet, like /fr/…) is never faked from English: it renders the not-found page (the host sends a real 404).
  const { locale, basePath } = parsePath(rawPath)
  // The blog exists per language only where articles are published in it: the pages decide that themselves (a language without articles answers 404 and the page shows not-found).
  const isBlogPath = basePath === BLOG_PATH || basePath.startsWith(`${BLOG_PATH}/`)
  const translated = locale === 'en' || (BUILT_LOCALES.includes(locale) && (hasTranslation(locale, basePath) || isBlogPath))
  const path = translated ? basePath : '/__not-found__'
  // Private creator pages render their own minimal header: no site navigation, footer or sales CTA.
  const PrivatePage = locale === 'en' ? PRIVATE_ROUTES[path] : undefined
  return { locale, path, Page: resolvePage(path), PrivatePage }
}

/* Loaders of every code chunk the first render of `pathname` needs (the route's page, and the homepage's lazily loaded creator carousel). src/main.jsx awaits them before
   hydrating: if one cannot be fetched the prerendered HTML is left untouched instead of being replaced by an error. */
export function chunkLoadersFor(pathname) {
  const { locale, path, Page, PrivatePage } = resolveRoute(pathname.replace(/\/$/, '') || '/')
  const components = path === PATHS.home ? (locale === 'es' ? [] : [HomeCreators]) : [PrivatePage || Page || NotFoundPage]
  return components.map(loaderOf).filter(Boolean)
}

export default function App() {
  const rawPath = typeof window !== 'undefined' ? window.location.pathname.replace(/\/$/, '') || '/' : '/'
  const { path, Page, PrivatePage } = resolveRoute(rawPath)

  if (PrivatePage) {
    return (
      <div className="bg-canvas text-ink min-h-screen antialiased">
        <Suspense fallback={PageFallback}>
          <PrivatePage />
        </Suspense>
      </div>
    )
  }

  return (
    <div className="bg-canvas text-ink min-h-screen antialiased">
      <Nav />
      <main>
        <Suspense fallback={PageFallback}>
          {path === PATHS.home ? <HomePage /> : Page ? <Page /> : <NotFoundPage />}
          <HashScroller />
        </Suspense>
      </main>
      <Footer />
    </div>
  )
}
