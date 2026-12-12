/* Copy for the trust and legal pages: About, Contact, Privacy Policy and Terms of Service. They render through src/TrustPage.jsx.

   STATUS: see TRUST_PAGES_PUBLISHED in src/config.js (drafts while false, published when true). Written only from facts that are already published on the site, recorded in this repository
   (src/seo/businessKnowledge.js, src/content/operator.js, the FAQ data, the form handlers in api/, docs/*.md, src/lib/analytics.js) or confirmed by the owner (Nov 2026).
   Anything that is not known is marked instead of being guessed:
     [OWNER TO CONFIRM: ...]  a fact only the owner can supply or check (dashboard setting, agreement, address).
     [LEGAL REVIEW: ...]      wording or a retention period that a legal adviser must approve (legal basis, liability, governing law).
   tests/trust-pages.test.mjs refuses to let TRUST_PAGES_PUBLISHED be true while either marker remains, or while the legally required operator details are hidden.
   The Privacy Policy and Terms are drafts for review by a legal adviser; nothing here is legal advice.

   Inline links: write [[label|/path]] and the template turns it into an anchor. Marker text must not contain a closing square bracket. */

import { CONTACT_EMAIL, CONTACT_PATH, PRESS_PATH, OFFER_PATHS, CREATOR_SHOWCASE_PATH, PRIVACY_PATH, TERMS_PATH, LEGAL_NOTICE_PATH, COMPANY_LINKEDIN_URL, INSTAGRAM_URL, LEGAL_NOTICE_DETAILS_APPROVED } from '../config.js'
import { BRAND, CREATOR_ALLOCATION, PRODUCTION_LANGUAGES, PRODUCTION_MODEL, INTERNATIONAL_CLIENTS, TALENT, USAGE_RIGHTS, TAX } from '../seo/businessKnowledge.js'
import { ELYON_PROOF } from './ugcProof.js'
import { pricingLine } from './entityFacts.js'
import { CONVRT_STATS } from '../lib/siteStats.js'
import { ORGANIC_PROOF } from './organicSocialPage.js'
import { OPERATOR } from './operator.js'
import { CURRENT_MARKETING_CONSENT_VERSION, marketingConsentText } from './marketingConsent.js'
import { consentConfigured } from '../lib/consent.js'

export const OWNER_MARKER = '[OWNER TO CONFIRM'
export const LEGAL_MARKER = '[LEGAL REVIEW'
export const MARKER_RE = /\[(?:OWNER TO CONFIRM|LEGAL REVIEW)[^\]]*\]/g
/* Each legal document carries ITS OWN last-updated date: change a date only when that document's text changes (owner, 27 Nov 2026). The translations read the same values (src/content/legal/context.js). */
export const LEGAL_DATES = { privacy: '12 December 2026', terms: '12 December 2026', legalNotice: '27 November 2026' }
export const DRAFT_DATE = LEGAL_DATES.privacy // kept for older imports
/* Whether Google Analytics is switched on in THIS build (VITE_GTM_ID set). The Privacy Policy describes the real state of the build it ships in. */
const ANALYTICS_ACTIVE = consentConfigured()
const LANGS = `${PRODUCTION_LANGUAGES.core.slice(0, -1).join(', ')} and ${PRODUCTION_LANGUAGES.core.at(-1)}`
const founder = BRAND.founder
/* The headline figures of the two published case studies, read from the data the service pages already use (their qualifiers are kept). */
const GRASPO = ORGANIC_PROOF.results[0]
const mail = `[[${CONTACT_EMAIL}|mailto:${CONTACT_EMAIL}]]`
export const CREATOR_FORM = 'https://forms.gle/Bg8ubU2tnmMj88m7A'

/* The legally required operator details (LSSI art. 10). The tax ID (NIF) and postal address are on file but stay private until the owner approves
   showing them (LEGAL_NOTICE_DETAILS_APPROVED); until then a visible marker shows where they go. */
export const operatorDetails = () => [
  `Trading name: ${OPERATOR.tradingName}`,
  `Operator: ${OPERATOR.name}, ${OPERATOR.structure}`,
  LEGAL_NOTICE_DETAILS_APPROVED
    ? `Tax identification number (NIF): ${OPERATOR.taxId}`
    : '[OWNER TO CONFIRM: show the operator’s tax identification number here. Spanish law requires it in a commercial website’s legal information (Ley 34/2002, art. 10); it is on file but not published until you approve it]',
  LEGAL_NOTICE_DETAILS_APPROVED
    ? `Postal address: ${OPERATOR.address}`
    : '[OWNER TO CONFIRM: show the operator’s postal address here. Spanish law requires a domicile or the address of an establishment in Spain (Ley 34/2002, art. 10); it is on file but not published until you approve it]',
  `Email: ${mail}`,
  `Other ways to reach us directly: [[contact form|${CONTACT_PATH}]] and [[CONVRT Studio on LinkedIn|${COMPANY_LINKEDIN_URL}]]`,
]

export const TRUST_CONTENT = {
  about: {
    h1: 'About CONVRT Studio',
    intro:
      'CONVRT Studio is a founder-led creative studio. We produce human-led UGC ads, SaaS and app videos, spokesperson videos and organic social content for businesses, with creative strategy, scripting, creator casting, filming and editing handled in one place, and a focus on performance-driven creative.',
    sections: [
      {
        heading: 'CONVRT Studio at a glance',
        body: [
          { list: [
            'What we do: [[UGC video ads|/ugc-video-agency]], [[SaaS and app video production|/saas-video-production]], [[spokesperson videos|/spokesperson-video-production]] and [[organic social video|/social-media-video-production]].',
            `Who we serve: businesses only, across industries including SaaS, e-commerce, apps, technology and consumer products. ${INTERNATIONAL_CLIENTS.text}`,
            'How we produce: creative strategy, scripts, creator casting, filming and editing in one studio. We work with both in-house talent and freelance creators. Our UGC and spokesperson videos feature real people on camera, not AI-generated avatars. You see relevant creator work before production and approve concepts and scripts before anything is filmed.',
            `Where we produce: ${PRODUCTION_MODEL.short}`,
            `Founder: CONVRT Studio is run by its founder, ${founder.name}, and operated as ${OPERATOR.structure}.`,
            `Languages: ${LANGS}. ${PRODUCTION_LANGUAGES.other}`,
            `Client work: Graspo, ${GRASPO.metric} ${GRASPO.metricLabel} on Facebook and Instagram, January to June 2026 ([[case study|${GRASPO.href}]]). Elyon Dubai, ${ELYON_PROOF.creativesProduced} creatives produced, including one creator-led video with a client-reported ${ELYON_PROOF.roas} ROAS ([[case study|${ELYON_PROOF.caseStudyHref}]]). Results are specific to each client and period; they are not typical and not guaranteed.`,
            `Packages and terms: ${pricingLine('en')}`,
            `Find us: convrt.studio, [[CONVRT Studio on LinkedIn|${COMPANY_LINKEDIN_URL}]], [[Instagram|${INSTAGRAM_URL}]] and the founder on [[LinkedIn|${founder.linkedin}]]. Official name, website and profiles are collected on our [[company facts and press page|${PRESS_PATH}]].`,
          ] },
        ],
      },
      {
        heading: 'What we do',
        body: [
          'We create video content designed to capture attention, build trust and drive action.',
          { list: [
            '[[UGC video ads|/ugc-video-agency]]: creator-led ads for paid social, produced end to end.',
            '[[SaaS and app video production|/saas-video-production]]: explainers, product demonstrations, animation and ads for SaaS, software and app brands, scoped to your brief.',
            '[[Spokesperson videos|/spokesperson-video-production]]: presenter-led videos for websites, product demos, apps and paid advertising.',
            '[[Organic social video|/social-media-video-production]]: content strategy, production, publishing and community management for Facebook, Instagram and TikTok.',
          ] },
          'Package prices and terms are on our [[pricing page|/pricing]]. We work with businesses only.',
        ],
      },
      {
        heading: 'A founder-led studio',
        body: [
          `CONVRT Studio is run by its founder, ${founder.name}.`,
          'You deal with one studio instead of coordinating several suppliers.',
        ],
      },
      {
        heading: "The founder's experience",
        body: [
          'These figures reflect our founder’s combined professional experience, including work through CONVRT Studio and previous creative production projects.',
        ],
      },
      {
        heading: 'How we work with creators',
        body: [
          `${TALENT.model} We recommend the creator or presenter who best fits your brand and share relevant work samples before production, and you can take part in the selection when you want to.`,
          `${CREATOR_ALLOCATION.answer[0]} Specific creators are subject to availability.`,
          `Freelance creators who would like to work with CONVRT Studio can apply through the [[creator form|${CREATOR_FORM}]]. CONVRT Studio decides which creators it works with. A creator’s video appears in our Creator Showcase only when that creator has agreed and CONVRT Studio has approved it.`,
          'Our UGC and spokesperson videos are made with human creative direction and quality control.',
          `The videos in our [[Creator Showcase|${CREATOR_SHOWCASE_PATH}]] are examples from independent creators. They illustrate styles and approaches and are not necessarily productions by CONVRT Studio.`,
        ],
      },
      {
        heading: 'Markets, production and languages',
        body: [
          `We produce in ${LANGS}. ${PRODUCTION_LANGUAGES.other} CONVRT Studio is registered in Spain.`,
          `${PRODUCTION_MODEL.text} ${PRODUCTION_MODEL.scope}`,
        ],
      },
      {
        heading: 'What we provide, and what we do not',
        body: [
          'Creative production, not media buying. We provide creative strategy, scripts, creator casting, filming, editing and finished, platform-ready videos. We do not buy media or manage your advertising accounts, so you keep control of distribution and spend. We never guarantee specific results: performance depends on your offer, audience and budget.',
          'Community management, not customer support. Organic packages include publishing on your accounts and community management, which covers engagement and brand relationships. Customer support is not part of the service.',
          'Finished videos, with optional raw footage. Every video is delivered finished and professionally edited. Raw footage is available only as an optional add-on alongside finished videos, never instead of them.',
          'Licensed usage rights. Usage rights license how you may use the videos for the period in your package. They are not a transfer of copyright ownership.',
        ],
      },
      {
        heading: "Let's build your next great creative.",
        body: [
          'Read how we approached [[Graspo|/case-studies/graspo]] and [[Elyon Dubai|/case-studies/elyon]], then [[get in touch|/contact]] or apply for the [[free Creative Growth Roadmap|' + OFFER_PATHS.roadmap + ']].',
        ],
      },
    ],
  },

  privacy: {
    h1: 'Privacy Policy',
    intro: `How CONVRT Studio handles personal information on www.convrt.studio. Last updated ${LEGAL_DATES.privacy}.`,
    sections: [
      {
        heading: 'Who is responsible for your information',
        body: [
          `The website www.convrt.studio is operated by a self-employed professional, trading as ${OPERATOR.tradingName} ("we", "us"). We decide how and why the information described below is used (we are the "controller").`,
          `For anything about this policy or your information, email ${mail}. The full operator details are in our [[Legal Notice|${LEGAL_NOTICE_PATH}]].`,
        ],
      },
      {
        heading: 'What this policy covers',
        body: [
          'Visitors and enquirers on this website. It is written for business contacts: our services are offered to businesses, not to consumers. Freelance creators who submit work through our private onboarding page receive a separate privacy notice at that step.',
        ],
      },
      {
        heading: 'What we collect, why, and on what basis',
        body: [
          'Each item below says what we collect, why, and the legal basis we rely on.',
          { list: [
            "Free Creative Growth Roadmap. To book the free strategy call we collect your name, your email and, optionally, your brand website or social profile; to send us a message instead we collect the same details and your message. We also record the language of the page, the page and button you used, the kind of traffic that brought you (for example the advertising network, if you arrived from an ad, but never the ad click identifier itself), the website that referred you, the campaign details in the link you arrived through (utm_source, utm_medium, utm_campaign, utm_content and utm_term) and, only if you accepted analytics, the first page of your visit. We email these details to ourselves through Resend to prepare the call or reply to you. If you then book a time, we check the booking with Calendly and email ourselves a confirmation linked to your request. Nothing is sent before you press the button, and these details are not added to our marketing list. Basis: steps you ask us to take before an agreement, and our legitimate interest in answering business enquiries.",
            'Free ad hooks. We collect your email address and the industry you choose, and use them to send you the hooks you asked for. Basis: your request. We may ask you to confirm your email first. Receiving the hooks does not add you to our marketing list.',
            'Free video application. We collect your name, work email, company website, your answers about your business (business type, monthly ad spend range, videos per month, type of video, timing, interest in ongoing production) and an optional description, to review the application and contact you about it. Basis: steps you ask us to take before an agreement, and our legitimate interest in running the offer. We receive an email alert for each application through our email sender, Resend.',
            'Referral Partner Program. We collect your name, email, partner type, program choice, and optionally your company or agency name and website or LinkedIn profile, to review your application and contact you about it. Basis: as for the free video application. The form has a required box confirming that we may use these details for that purpose.',
            'General enquiry form. On the Contact page we collect your name, email, brand or company name, the service you are interested in, your message and your confirmation that you have read this policy, and optionally your website or social profile and an estimated budget range. We email these details to ourselves and use them to reply to you, to decide whether and how we can help, and to prepare a proposal if you ask for one. They are not added to our marketing list. Basis: steps you ask us to take before an agreement, and our legitimate interest in answering business enquiries.',
            'Project application. When you apply for a package we collect your name, email, brand or company name, your website or social profile, the package you selected, your answers about your project (a description and objective, your advertising spend or current social media activity, for custom projects the type of production and an estimated budget, how soon you are ready, your desired start date and production languages) and your acknowledgement of the package terms. We also record the language of the page, the page you came from and, if you arrived through a campaign link, its campaign details (utm_source, utm_medium, utm_campaign, utm_content and utm_term) and, only if you accepted analytics, the first page of your visit. We email these details to ourselves to review your application and decide the next step personally. The price shown comes from our own pricing, never from your browser. The application is not a purchase and does not authorise a payment. They are not added to our marketing list. Basis: as for the general enquiry form.',
            'Email and calls. If you email us or book a call, we use what you send to reply and to work with you. Basis: your request, and our legitimate interest in answering business enquiries.',
            'Technical data. Our hosting provider, Vercel, processes your IP address and request details to serve the website and keep it secure. Videos on the site are delivered through Cloudflare Stream. Basis: our legitimate interest in a secure, working website.',
            'Creator form. The link for freelance creators opens a Google Form; what you enter there is handled through Google Forms.',
            'Accounting and legal records. If you become a client we keep the contracts, invoices and records the law requires. Basis: legal obligation and the contract.',
          ] },
        ],
      },
      {
        heading: 'Marketing emails (optional, separate from everything else)',
        body: [
          'We send promotional emails (creative tips and offers) only if you tick the optional box that appears next to some of our forms (not the general enquiry form or the project application). The box is never ticked for you, and you can submit every form without ticking it. Not ticking it never affects your application, the resource you asked for, or any reply from us.',
          `The wording you agree to is: "${marketingConsentText()}" We keep applications and requests separate from our marketing list. When you tick the box we record that you agreed, the date and time, which form you used and the version of the wording you saw (currently ${CURRENT_MARKETING_CONSENT_VERSION}), and add your address to the marketing list. Basis: your consent.`,
          'Emails about your application, the resource you requested, a booking or a project you have with us are service messages, not marketing, and are not covered by this choice.',
          'You can withdraw your consent at any time, free of charge: use the unsubscribe link in any marketing email (every marketing email includes one and says who we are), or email us. Unsubscribing stops promotional emails; we keep a minimal record that you unsubscribed so that we do not email you again. It does not affect any application you made.',
        ],
      },
      {
        heading: 'Booking a call',
        body: [
          "The booking calendar is provided by Calendly, a separate company. It is used for the free Creative Growth Roadmap call and for calls we invite you to book after replying to an enquiry; there is no other booking link on this website. Calendly collects the details you enter there (such as name, email and any answers) under its own privacy notice, and we receive the booking details and use them to hold the call and follow up on it.",
          "On the Creative Growth Roadmap page, the Calendly calendar loads on our page only after you submit your details and choose to continue to the calendar; nothing from Calendly loads before that or on any other page. Your name, your email and the campaign details of the link you arrived through are passed to Calendly to fill in its form. Once the calendar loads, Calendly and the services it uses (including its payment and monitoring providers) may set cookies of their own under Calendly’s own cookie notice, and Calendly may show its own cookie choices. We do not control them. If you prefer, you can open the calendar in a new tab on Calendly’s own website, or email us instead.",
        ],
      },
      {
        heading: 'Cookies and browser storage',
        body: ANALYTICS_ACTIVE
          ? [
              'Cookie choices on this website: strictly necessary storage is always on; analytics cookies and marketing (advertising) cookies are off unless you turn them on. The cookie banner lets you accept all, reject all or choose categories, and you can change or withdraw your choice at any time with the "Cookie settings" link in the footer. Withdrawing stops analytics events and removes Google\'s cookies from this site. The site does not set advertising cookies today. These choices are about cookies only; marketing emails are a separate choice on our forms.',
            ]
          : [
              'At the moment this website sets no analytics or advertising cookies and shows no cookie banner: Google Analytics is not active (see "Analytics"). If we switch it on, a cookie banner will appear first, analytics will run only if you accept it, and you will be able to change or withdraw your choice at any time. The cookie choices are about cookies only; marketing emails are a separate choice on our forms.',
            ],
      },
      {
        heading: 'Browser storage we use',
        body: [
          'Your browser\'s storage on this site stays on your device:',
          { list: [
            'convrt_consent_v1 (kept until you change it or clear your browser data): your cookie choice.',
            'convrt_language (kept until you clear your browser data): the language you chose on purpose (English, Spanish, French or Arabic), or that you closed the language suggestion, so we do not ask again. It is never sent to us and never changes what a page shows. The suggestion itself appears only to visitors whose request comes from Spain (Spanish), from France or another French-speaking country (French), or from an Arabic-speaking country (Arabic): our hosting provider (Vercel) tells our server the country of the request, our server answers only yes or no and stores nothing, and your browser location is never requested.',
            "convrt_scale_attribution (this browser tab only): the campaign details in the link you arrived through (utm_source, utm_medium, utm_campaign, utm_content and utm_term), the name of the advertising network if you arrived from an ad (for example “google”) and the website that referred you (its domain only), so they can be passed on to our booking calendar or included in an application, request or message you send us. We do not store advertising click identifiers (such as gclid or fbclid).",
            'convrt_landing_page (this browser session only, and only if you accept analytics): the first page of your visit, used to see which pages lead to enquiries.',
            'Google Analytics cookies _ga and _ga_<container ID>, only if you accept analytics: Google documents a lifetime of up to two years for them.',
          ] },
          'Embedded third-party services, such as the video player and the booking calendar, may set cookies of their own, under their own notices.',
        ],
      },
      {
        heading: 'Analytics',
        body: [
          ANALYTICS_ACTIVE
            ? 'This website uses Google Analytics, through Google Tag Manager, to see which pages are visited and which lead to enquiries, but only if you accept analytics cookies.'
            : 'Google Analytics, through Google Tag Manager, is not active on this website today: nothing is loaded from Google and no analytics cookies are set. We intend to switch it on in future. When we do, it will work only if you accept analytics cookies, and the points below describe how.',
          'Analytics events record page views and actions such as clicking a call-to-action or completing a form. They never include your name, email address or anything you type into a form. Our Google Analytics settings are: Google signals off, collection of user-provided data off, automatic form-interaction tracking off, browser-history page views off, and event and user data kept for 14 months with "reset on new activity" off.',
        ],
      },
      {
        heading: 'Who we share information with',
        body: [
          'Only with service providers that handle it on our behalf, under their own standard terms and privacy notices: MailerLite (application, request and email-list records, and sending our emails), Resend (email alerts to us when someone applies, sends an enquiry or requests a call), Calendly (call bookings), Vercel (hosting), Cloudflare (video delivery) and Google (our business email, the Google Form for freelance creators and, once analytics is switched on and only if you accept it, analytics). We have no other customer database or CRM. We do not sell personal information.',
        ],
      },
      {
        heading: 'Transfers outside the European Economic Area',
        body: [
          'Some of these providers are US companies or process information in the United States. According to their own published documentation, Resend stores customer data in the United States, whichever sending region is selected, and is certified under the EU-US Data Privacy Framework; Calendly is located in the United States and relies on the EU-US Data Privacy Framework, with the EU Standard Contractual Clauses as a fallback; and Cloudflare’s data-processing terms rely on the EU-US Data Privacy Framework with the Standard Contractual Clauses as a fallback.',
          'Our website functions run in Frankfurt, Germany, on Vercel, a US company; the pages and files of the website are delivered through Vercel’s global network. According to their own published documentation, Vercel and Google rely on the EU-US Data Privacy Framework and on the Standard Contractual Clauses. For MailerLite we have not yet confirmed every place where information is stored or the transfer safeguard that applies. You can ask us at the address above for what we know.',
        ],
      },
      {
        heading: 'How long we keep it',
        body: [
          'These are our retention periods. We apply them by reviewing our records periodically:',
          { list: [
            'Applications, enquiries and project applications (including the copies held in our email inbox) that do not lead to a project: 12 months after our last meaningful contact with you.',
            'Booking records: 12 months, unless an ongoing business relationship justifies keeping them longer.',
            'Marketing email list: until you withdraw your consent or unsubscribe, with a periodic review of inactive addresses.',
            'Contracts, invoices and accounting records: as long as Spanish law requires.',
            'Google Analytics event and user data (once analytics is on): 14 months.',
          ] },
        ],
      },
      {
        heading: 'Your rights and how to complain',
        body: [
          'You can ask us to access, correct or delete your personal information, to restrict or object to its use, and to receive a copy of it in a portable format. Where we rely on consent, you can withdraw it at any time, for example by unsubscribing from an email or changing your cookie settings; withdrawing does not affect what we did before.',
          `To use these rights, email ${mail}. We will answer within the time the law allows.`,
          'You can complain to the Spanish data protection authority, the Agencia Española de Protección de Datos (AEPD), at www.aepd.es, or to the authority in the country where you live or work.',
        ],
      },
      {
        heading: 'Security and children',
        body: ['We use reputable providers and limit who can see applications, but no system is completely secure. The website is intended for business users and is not directed at children.'],
      },
      {
        heading: 'Changes',
        body: [`We may update this policy and will change the date when we do. Related: our [[Terms and Conditions|${TERMS_PATH}]] and [[Legal Notice|${LEGAL_NOTICE_PATH}]].`],
      },
    ],
  },

  terms: {
    h1: 'Terms and Conditions',
    intro: `The terms for using the CONVRT Studio website and its free offers, and our general commercial terms for paid packages. Last updated ${LEGAL_DATES.terms}.`,
    sections: [
      {
        heading: 'About these terms',
        body: [
          `By using www.convrt.studio you agree to these terms. The site is operated by ${OPERATOR.name}, trading as ${OPERATOR.tradingName}; the full operator details are in the [[Legal Notice|${LEGAL_NOTICE_PATH}]]. These terms are for businesses: our services are offered to businesses only, and the website is not intended for consumers. See also our [[Privacy Policy|${PRIVACY_PATH}]].`,
        ],
      },
      {
        heading: 'Using the website',
        body: [
          'You may use the website to learn about our services and to contact us or apply for our offers. Do not misuse it: do not try to disrupt or gain unauthorised access to it, send false or misleading information through its forms, or use it to send us unsolicited commercial material.',
        ],
      },
      {
        heading: 'Enquiries and applications',
        body: [
          `Sending an enquiry or application does not create a contract and does not oblige either side. We review applications ourselves, we may decline or not respond to any of them, and we do not promise a reply time. Please give accurate information. Submitting an application, or confirming that you have read the information about a package, is not a binding purchase agreement and does not authorise a payment. How we use it is described in the [[Privacy Policy|${PRIVACY_PATH}]].`,
        ],
      },
      {
        heading: 'Free creative concepts offer',
        body: [
          "The free Creative Growth Roadmap gives five personalised ad concepts, presented on a free strategy call. It does not include producing the ads, there is no obligation to hire CONVRT Studio, and the concepts are provided for your evaluation.",
        ],
      },
      {
        heading: 'Free Video Production eligibility',
        body: [
          'The free video production is by application and is limited. We review every application and invite the right-fit businesses to a short call before anything goes into production. Offers are subject to fit and production conditions, and we do not guarantee that an application will be accepted. The offer includes one video and two bonus hook variations; the final scope is confirmed with the selected business in writing.',
        ],
      },
      {
        heading: 'Free ad hooks and other free resources',
        body: ['The free ad hooks are sent by email to the address you provide. They are general creative inspiration and are provided as they are.'],
      },
      {
        heading: 'Our services and how they are agreed',
        body: [
          `The packages and prices on this site describe how we typically work. A paid engagement starts only when we have agreed the scope, price and terms in writing. ${TAX.statement}`,
          'Custom projects, including SaaS and app demos and explainers, are scoped individually.',
        ],
      },
      {
        heading: 'Payment',
        body: [
          'One-time production packages are payable in full upfront, unless otherwise agreed in writing. Monthly packages are invoiced monthly in advance. Invoices are payable within seven calendar days of the invoice date, unless otherwise agreed in writing.',
          'Production does not start until the required initial payment has been received. If a payment is overdue, we may pause production and adjust delivery timelines. Nothing in these terms limits any rights we have under applicable law in respect of late payment.',
        ],
      },
      {
        heading: 'Commitments, cancellation and refunds',
        body: [
          'Creative Testing Sprint and Sprint Plus monthly packages have an initial three-month commitment. Organic Light and Organic Growth packages have an initial six-month commitment. After the initial commitment, monthly packages continue on a month-to-month basis unless otherwise agreed in writing.',
          'Cancelling a monthly package requires at least 30 calendar days\' written notice before the applicable renewal date. Cancellation cannot take effect before the initial commitment has been fulfilled, unless otherwise agreed in writing, and does not remove any payment obligation that is already outstanding.',
          'One-time production packages do not renew automatically. If you cancel before work begins, we will refund the amount paid, less any agreed non-recoverable costs already incurred. If you cancel after work has begun, we are entitled to payment for the work already completed and for agreed non-recoverable production costs, including creator bookings and other committed expenses, and any remaining eligible balance will be refunded.',
          'Completed and delivered work is not refundable merely because you change your mind or because the content does not achieve the marketing results you wanted. These provisions do not limit any mandatory legal rights or remedies.',
        ],
      },
      {
        heading: 'Your responsibilities, timelines and delays',
        body: [
          'You are responsible for providing the information, materials and approvals reasonably required to complete your project. Depending on the project, this may include:',
          { list: [
            'product samples and timely product shipping;',
            'brand guidelines and assets;',
            'accurate product or service information;',
            'relevant access, permissions and supporting materials;',
            'feedback and approvals;',
            'confirmation that the materials you supply and your advertising claims may lawfully be used.',
          ] },
          'Production timelines for Creative Testing packages begin once the required payment has been received, the necessary materials and products are available, and the relevant concepts and scripts have been approved. Delays in receiving products, information, feedback or approvals may extend production and delivery timelines, and CONVRT Studio is not responsible for delivery delays caused by a failure to provide necessary materials or approvals on time.',
          'Any additional costs resulting from significant client-requested changes or delays will be communicated to you and agreed before they are incurred.',
        ],
      },
      {
        heading: 'Revisions',
        body: [
          'Each Creative Testing package includes two revision rounds per concept, as stated on the pricing page. Included revisions cover reasonable adjustments within the originally agreed brief. Additional revisions are available at an extra cost, agreed with you before the additional work begins.',
          'Changes to approved concepts, scripts, creative direction or project scope that require substantial additional production or reshooting may be quoted separately. Corrections needed because CONVRT Studio did not follow the agreed brief do not count towards your included revisions.',
        ],
      },
      {
        heading: 'Creator Showcase',
        body: ['Videos in the Creator Showcase and in service-page galleries are examples from independent creators. They are shown to illustrate styles and approaches and are not necessarily productions by CONVRT Studio.'],
      },
      {
        heading: 'Usage rights',
        body: [
          `Where usage rights are included in a package, they license how you may use the finished videos (for example ${USAGE_RIGHTS.includedMonths} months of worldwide use in our standard packages). They are not a transfer of copyright ownership. The exact terms are set out in your agreement.`,
        ],
      },
      {
        heading: 'Website content and intellectual property',
        body: [
          'The text, design, logo, trademarks and original media on this site belong to CONVRT Studio or the people who made them and may not be copied, reused or adapted without permission, except as the law allows. Videos shown on the site remain the property of their owners and are shown with their permission. Links to third-party services are provided for convenience; we are not responsible for their content or practices.',
        ],
      },
      {
        heading: 'No guarantee of results',
        body: ['We never guarantee specific business or advertising results, such as sales, leads, return on ad spend or audience growth. Performance depends on factors such as your offer, audience, budget and platform. The examples and case studies on this site show what happened for the businesses concerned and are not a promise that you will achieve the same.'],
      },
      {
        heading: 'Liability',
        body: [
          'The website and its content are provided as they are. To the extent the law allows, CONVRT Studio is not liable for indirect or consequential loss, or for loss of profit, revenue or data, arising from the use of the website or from reliance on its content, and its total liability for the use of the website is limited to direct damage. Nothing in these terms limits liability that cannot be limited by law.',
        ],
      },
      {
        heading: 'Governing law and disputes',
        body: ['These terms are governed by Spanish law. Disputes between CONVRT Studio and a business user are submitted to the competent Spanish courts.'],
      },
      {
        heading: 'Website terms and signed client agreements',
        body: [
          'These terms cover the use of the website and our free offers, and set out our general commercial framework for paid packages. They do not prevent individually negotiated arrangements: a paid project is governed by the written agreement, order or proposal that both sides accept for it. If an individually agreed written agreement conflicts with these terms, it prevails for that project, subject to applicable mandatory law.',
        ],
      },
      {
        heading: 'Changes and contact',
        body: [`We may update these terms and will change the date when we do. Questions: ${mail}.`],
      },
    ],
  },

  legalNotice: {
    h1: 'Legal Notice',
    intro: `The information about the operator of www.convrt.studio that Spanish law (Ley 34/2002, de servicios de la sociedad de la información, art. 10) requires a commercial website to make available. Last updated ${LEGAL_DATES.legalNotice}.`,
    sections: [
      {
        heading: 'Website operator',
        body: [{ list: operatorDetails() }],
      },
      {
        heading: 'Activity and audience',
        body: [
          'CONVRT Studio is a founder-led creative studio that produces UGC, SaaS and app, spokesperson and organic social video for businesses. Its services are offered to businesses only, not to consumers.',
        ],
      },
      {
        heading: 'Prices and taxes',
        body: [`Prices displayed on this website are shown in US dollars (USD) or euros (EUR), as indicated on the relevant page. The applicable currency, pricing and payment terms will be confirmed in the written project agreement. ${TAX.statement} See the [[pricing page|/pricing]].`],
      },
      {
        heading: 'Intellectual property',
        body: [
          'The text, design, logo, trademarks and original media on this website belong to CONVRT Studio or the people who made them and may not be copied, reused or adapted without permission, except as the law allows. Videos shown in the Creator Showcase are examples from independent creators and remain the property of their owners.',
        ],
      },
      {
        heading: 'Content and links',
        body: [
          'We publish the information on this website in good faith and may change it at any time. It does not guarantee any result. Links to other websites are provided for convenience; we are not responsible for their content.',
        ],
      },
      {
        heading: 'Personal data and cookies',
        body: [`How we handle personal information, cookies and browser storage is explained in the [[Privacy Policy|${PRIVACY_PATH}]].`],
      },
      {
        heading: 'Terms, applicable law and jurisdiction',
        body: [`The use of the website and the free offers is governed by our [[Terms and Conditions|${TERMS_PATH}]]. Spanish law applies, and disputes between CONVRT Studio and a business user are submitted to the competent Spanish courts.`],
      },
    ],
  },
}

/* Plain text of a page (links reduced to their label), for tests and the draft check. */
export const plainText = (page) => {
  const strip = (s) => s.replace(/\[\[([^\]|]+)\|[^\]]+\]\]/g, '$1')
  const parts = [page.h1, page.intro]
  for (const s of page.sections) {
    parts.push(s.heading)
    for (const b of s.body) parts.push(...(typeof b === 'string' ? [b] : b.list))
  }
  return parts.map(strip).join('\n')
}

/* Every unresolved marker: [OWNER TO CONFIRM: ...] and [LEGAL REVIEW: ...]. */
export const ownerMarkersIn = (page) => (plainText(page).match(MARKER_RE) || [])
