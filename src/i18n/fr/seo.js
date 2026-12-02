/* FRENCH PAGE-LEVEL SEO: title, description and social copy per translated page, keyed by the ENGLISH base path. Same role as SITE_SEO in src/seo/siteSeo.js and ES_SEO.
   Prices come from the French pricing configuration (never retyped).

   Keyword → page decisions (completed French Keyword Planner research, Nov 2026; volumes are rounded, directional estimates, never exact demand, and a blank estimate is not zero):
     /fr/                       broad commercial video production: agence vidéo publicitaire, production vidéo publicitaire, création de contenus  (P1: agence de production vidéo 500, agence création vidéo)
     /fr/ugc-video-agency       agence UGC (P1: "agence ugc" 500, "agence ugc france" 50): the agency-buying intent, one page, no city pages (no French office is claimed)
     /fr/pricing                tarifs UGC / prix de production vidéo (decision-stage terms with no measured volume, still buyer-relevant)
     /fr/creator-showcase       exemples de vidéos UGC de créateurs francophones
   /fr/spokesperson-video-production   vidéo Spokesperson (seed "vidéo porte parole", "vidéo avec présentateur": no measured volume; adjacent "vidéo présentation entreprise" 500). Own page: the
                                       presenter-led, scripted video for site, demos, apps and ads, never "agence UGC"
   /fr/saas-video-production           vidéos explicatives SaaS et démos produit (Phase 5 title; earlier owner naming, 2026-11-26; the seeds below are the earlier ones: keyword targeting is for the SEO phase) (seeds "vidéo explicative saas", "vidéo démonstration logiciel", "agence vidéo saas": no measured volume): explainers, product demos, animated videos
   /fr/social-media-video-production   vidéos pour les réseaux sociaux, contenu organique ("agence vidéo réseaux sociaux" 50, "agence production vidéo réseaux sociaux" seed): short-form organic video, never paid UGC
   Distinct primary keyword per page: FR_PRIMARY_KEYWORDS below (tests/french-services.test.mjs checks each one is in its page's title and H1 and that no page borrows another's).
   The homepage deliberately does NOT target "agence UGC" as its primary phrase, so the two pages do not compete; it introduces UGC and links to the dedicated page. */

import { SPRINT, USAGE_RIGHTS } from '../../seo/businessKnowledge.js'
import { priceOf, formatPrice, isPricingApproved } from '../pricing.js'

/* French share image. The default OG image (public/og/convrt-og.png) has ENGLISH text burned into it, so French pages reuse it only until a French version exists. Add
   public/og/convrt-og-fr.png (1200x630 PNG, same layout) and set this to true: every French page then switches by itself.
   tests/i18n.test.mjs checks that the file exists, is 1200x630 PNG, whenever this is true. */
export const FR_OG_IMAGE_READY = true // public/og/convrt-og-fr.png: same layout as the English image, French text (rendered from HTML with the site's Inter font)
export const FR_OG_IMAGE_PATH = '/og/convrt-og-fr.png'

export const FR_OG_IMAGE_ALT = 'CONVRT Studio : des vidéos publicitaires pensées pour capter l’attention. Publicités UGC, vidéos Spokesperson et contenus pour les réseaux sociaux.'

/* The primary keyword of each French service page (one each, so the pages never compete: « agence UGC » belongs to /fr/ugc-video-agency only). The rounded Keyword Planner volumes, when
   any, are in the header above; most of these seeds have none, so no volume is quoted anywhere. */
export const FR_PRIMARY_KEYWORDS = {
  '/ugc-video-agency': 'agence UGC',
  '/spokesperson-video-production': 'Spokesperson', // the owner's service term (2026-11-24); « porte-parole » stays in the description for the search term
  '/saas-video-production': 'vidéos explicatives SaaS', // Phase 5 keyword plan (27 Nov 2026): « vidéo explicative SaaS »; the service name « SaaS et applications » stays in the H1 and the page
  '/social-media-video-production': 'réseaux sociaux',
}

export const FR_SEO = {
  '/press': {
    title: 'Informations sur l’entreprise et presse | CONVRT Studio',
    description:
      'Nom officiel, site web, services, langues, fondateur et profils vérifiés de CONVRT Studio, un studio de production vidéo créative dirigé par son fondateur.',
  },
  '/about': {
    title: 'À propos de CONVRT Studio | Production vidéo créative',
    description:
      'CONVRT Studio est un studio créatif qui associe stratégie, créateurs et production vidéo pour des vidéos qui captent l’attention et font progresser les marques.',
  },
  '/contact': {
    title: 'Contact | Parlons de votre projet | CONVRT Studio',
    description:
      'Parlez-nous de votre projet : vidéos UGC, spokesperson, contenu organique ou partenariat créatif durable. Envoyez votre demande ou écrivez-nous.',
  },
  '/privacy': {
    title: 'Politique de confidentialité | CONVRT Studio',
    description:
      'Comment CONVRT Studio collecte, utilise et protège les données personnelles sur convrt.studio, et comment gérer les cookies et vos données.',
  },
  '/terms': {
    title: 'Conditions générales | CONVRT Studio',
    description:
      'Conditions d’utilisation du site de CONVRT Studio et de ses offres gratuites, et façon dont les services payants sont convenus. Pour les entreprises.',
  },
  '/legal-notice': {
    title: 'Mentions légales | CONVRT Studio',
    description:
      'Qui exploite convrt.studio : exploitant, numéro fiscal (NIF), adresse postale et coordonnées exigés par la loi espagnole, et conditions d’utilisation.',
  },
  '/': {
    title: 'Agence vidéo publicitaire et contenus | CONVRT Studio',
    description:
      'CONVRT Studio crée des publicités vidéo, des contenus UGC et des vidéos SaaS. Une stratégie créative et une production pensées pour la performance.',
    ogTitle: 'CONVRT Studio : des vidéos publicitaires pensées pour capter l’attention',
    ogDescription: 'Publicités UGC, vidéos Spokesperson, contenus pour les réseaux sociaux et stratégie créative, pour des campagnes qui se démarquent.',
  },
  '/ugc-video-agency': {
    title: 'Agence UGC : vidéos UGC pour vos publicités | CONVRT Studio',
    // The "dès X/mois" price appears only while the EUR pricing is approved; the amounts are the owner-approved ones (src/i18n/fr/pricing.js).
    description: isPricingApproved('fr')
      ? `Agence UGC : vidéos UGC pour vos publicités sociales, de la stratégie au montage. Dès ${formatPrice('fr', priceOf('fr', SPRINT.monthly))} HT/mois, ${USAGE_RIGHTS.includedMonths} mois de droits d’utilisation inclus.`
      : `Agence UGC : vidéos UGC pour vos publicités sur les réseaux sociaux, de la stratégie au montage. Offres mensuelles et ponctuelles, avec ${USAGE_RIGHTS.includedMonths} mois de droits d’utilisation mondiaux inclus.`,
    ogTitle: 'CONVRT Studio : des publicités UGC pensées pour les réseaux sociaux payants',
    ogDescription: 'Des publicités UGC portées par de vrais créateurs, produites de A à Z, avec des tarifs et des droits d’utilisation transparents.',
  },
  '/spokesperson-video-production': {
    title: 'Vidéos avec présentateur – Spokesperson | CONVRT Studio',
    description:
      'Vidéos Spokesperson : de vrais porte-parole face caméra, en plusieurs langues, pour votre site, vos démos et vos publicités. Du script au montage.',
    ogTitle: 'CONVRT Studio : production de vidéos Spokesperson',
    ogDescription: 'Des vidéos Spokesperson portées par de vrais présentateurs, en plusieurs langues, pour votre site, vos démos produit, vos applications et vos publicités.',
  },
  '/saas-video-production': {
    title: 'Vidéos explicatives SaaS et démos produit | CONVRT Studio',
    description:
      'Production vidéo pour SaaS, logiciels et applications : vidéos explicatives, démonstrations produit, vidéos animées et publicités, du concept à la livraison.',
    ogTitle: 'CONVRT Studio : production vidéo pour les éditeurs de SaaS, de logiciels et d’applications',
    ogDescription: 'Vidéos explicatives, démonstrations produit, vidéos animées et publicités pour les logiciels et les applications : stratégie, script, présentateurs, motion design et montage au même endroit.',
  },
  '/social-media-video-production': {
    title: 'Agence vidéo pour les réseaux sociaux | CONVRT Studio',
    description:
      'Vidéos organiques pour Instagram, TikTok et Facebook : contenu court porté par des humains, de la stratégie à la publication et à l’animation de communauté.',
    ogTitle: 'CONVRT Studio : production et gestion de vidéos organiques pour les réseaux sociaux',
    ogDescription: 'Des vidéos courtes portées par des humains pour vos réseaux sociaux, de la stratégie de contenu et du script au tournage, au montage, à la publication et à l’animation de communauté.',
  },
  '/pricing': {
    title: 'Tarifs UGC et production vidéo publicitaire | CONVRT Studio',
    description:
      'Offres de production UGC, publicités vidéo et contenus pour les réseaux sociaux : prix en euros hors taxes, livrables, droits d’utilisation et révisions.',
  },
  '/creator-showcase': {
    title: 'Exemples vidéo UGC de créateurs francophones | CONVRT Studio',
    description:
      'Exemples de vidéos UGC de créateurs francophones indépendants : produits, applications et services. Ce ne sont pas des productions CONVRT Studio.',
    ogTitle: 'Creator Showcase CONVRT Studio : exemples de vidéos UGC francophones',
    ogDescription: 'De vraies vidéos de créateurs francophones indépendants, pour comparer les styles et les approches créatives.',
  },
  '/case-studies/graspo': {
    title: 'Étude de cas Graspo : 10,7 M vues organiques | CONVRT Studio',
    description:
      'Comment CONVRT Studio a bâti la présence organique de Graspo en arabe : 10,7 M de vues, 3,4 M de comptes touchés et 75 prospects entrants (janvier à juin 2026).',
    ogTitle: 'Graspo × CONVRT Studio : de l’expertise en impression à 10,7 M de vues organiques',
    ogDescription: 'Une étude de cas de gestion de contenu pour les réseaux sociaux : stratégie, production et suivi des demandes entrantes sur les marchés arabophones.',
  },
  '/case-studies/elyon': {
    title: 'Étude de cas Elyon Dubai : annonces créateurs | CONVRT Studio',
    description:
      'Comment CONVRT Studio a bâti un système de publicités avec créateurs pour Elyon Dubai : 160+ créations, interviews de rue et une vidéo à 5,28× de ROAS déclaré.',
    ogTitle: 'Elyon Dubai × CONVRT Studio : des créations publicitaires pour une marque de parfums de luxe',
    ogDescription: 'Des publicités avec créateurs, des interviews de rue et des tests créatifs continus, transformés en achats mesurables pour Elyon Dubai.',
  },
  // Same content as /fr/case-studies/graspo (the default study, exactly as in English): a duplicate that points at the original.
  '/case-studies': {
    title: 'Études de cas : Graspo et Elyon Dubai | CONVRT Studio',
    description: 'Deux études de cas CONVRT Studio : le contenu organique de Graspo sur les marchés arabophones et les publicités avec créateurs d’Elyon Dubai.',
  },
  '/referrals': {
    title: 'Programme de parrainage CONVRT Studio | Gagnez des récompenses',
    description: 'Recommandez des marques SaaS et e-commerce à CONVRT Studio et soyez récompensé lorsqu’elles deviennent clientes. Les marques que vous recommandez bénéficient d’une amélioration créative offerte.',
  },
  '/project-application': {
    title: 'Demande de projet | CONVRT Studio',
    description: 'Demandez une formule de production CONVRT Studio. Parlez-nous de votre marque et de votre projet : nous étudierons votre demande avant de revenir vers vous pour définir la suite.',
  },
  '/creative-growth-roadmap': {
    title: 'Stratégie créative offerte : 5 concepts publicitaires | CONVRT Studio',
    description:
      'Recevez cinq concepts publicitaires pensés pour votre marque : angles créatifs, hooks et recommandations de test, présentés lors d’une session stratégique offerte.',
  },
  '/risk-free-trial': {
    title: '1 vidéo offerte : testez notre production | CONVRT Studio',
    description:
      'Candidatez pour recevoir une vidéo de test produite par CONVRT Studio, avec deux variantes de hook à tester. Chaque candidature est examinée et l’offre reste soumise à validation et aux conditions du programme.',
  },
}
