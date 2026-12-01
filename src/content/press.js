/* COMPANY FACTS AND PRESS INFORMATION (/press, /es/press, /fr/press, /ar/press): the words, in four languages (docs/brand-entity.md).

   Written only from facts that are already published on this website or recorded in src/seo/businessKnowledge.js, src/content/operator.js and src/config.js. It states NO founding date, team size, office, award,
   rating or client count, because none was supplied. The four founder-experience figures are shown ONLY in their own section, under the same disclosure the About page prints (read from the About
   content of each language), plus one sentence saying they are not figures for CONVRT Studio alone. No other company is named, compared or contrasted.

   The es / fr / ar words were written on 1 Dec 2026 from the English and the owner-approved About copy of each language: they have NOT yet been read by a native speaker. Change them only through the owner's review.
   Text fields may carry [[label|target]] link tokens (rendered by <Inline>); internal targets are localized at render time. A function (not a constant) so the prices and the dictionary-backed sentences are read at render. */

import { CONTACT_EMAIL, COMPANY_LINKEDIN_URL, FOUNDER_LINKEDIN_URL, INSTAGRAM_URL, SITE_URL, OG_IMAGE } from '../config.js'
import { BRAND } from '../seo/businessKnowledge.js'
import { translate } from '../i18n/tr.js'
import { ENTITY_DEFINITION, pricingLine } from './entityFacts.js'
import ABOUT_EN from './about/english.js'
import ABOUT_ES from './about/es.js'
import ABOUT_FR from './about/fr.js'
import ABOUT_AR from './about/ar.js'

const ABOUT = { en: ABOUT_EN, es: ABOUT_ES, fr: ABOUT_FR, ar: ABOUT_AR }
const founder = BRAND.founder
const mail = `[[${CONTACT_EMAIL}|mailto:${CONTACT_EMAIL}]]`

const CLARIFIER = {
  en: 'They are not figures for CONVRT Studio alone.',
  es: 'No son cifras exclusivas de CONVRT Studio.',
  fr: 'Ces chiffres ne concernent pas uniquement CONVRT Studio.',
  ar: 'وهي ليست أرقامًا خاصة بـ CONVRT Studio وحده.',
}

/* The sentences that differ by language. Everything numeric or already translated elsewhere (definition, prices, About disclosure, production model) is composed in pressContent(). */
const WORDS = {
  en: {
    badge: 'Press & company facts',
    h1: { lead: 'CONVRT Studio', accent: 'company facts' },
    intro: 'The facts below describe CONVRT Studio, the creative video production studio at convrt.studio. They are the same facts published across this website, collected in one place for journalists, partners, directories and anyone who needs to refer to CONVRT Studio accurately.',
    factsHeading: 'Company facts',
    labels: { name: 'Official name', website: 'Official website', what: 'What it is', services: 'Services', customers: 'Customers', languages: 'Languages', production: 'How it produces', positioning: 'Positioning', founder: 'Founder', operator: 'Operator', pricing: 'Pricing', contact: 'Contact' },
    name: 'CONVRT Studio. Short name: CONVRT.',
    website: 'www.convrt.studio. This is the official website of CONVRT Studio; its official profiles are listed below.',
    services: '[[UGC video ads|/ugc-video-agency]], [[SaaS and app video production|/saas-video-production]], [[spokesperson videos|/spokesperson-video-production]] and [[organic social video|/social-media-video-production]].',
    languages: 'English, Spanish, French and Arabic. Other languages are available on request, subject to creator availability.',
    production: 'Creative strategy, scripts, creator casting, filming and editing in one studio, with both in-house talent and freelance creators. Real people on camera, not AI-generated avatars.',
    positioning: 'A founder-led studio focused on performance-driven creative. Creative production, not media buying: CONVRT Studio does not buy media or manage its clients’ advertising accounts.',
    founderRole: 'Founder',
    founderLinkLabel: 'LinkedIn',
    operator: 'Operated as a self-employed professional (autónomo) registered in Spain. The operator’s details are in the [[Legal Notice|/legal-notice]].',
    contact: (m) => `${m}, or the [[contact form|/contact]].`,
    boilerplateHeading: 'Short description for press and directories',
    boilerplate: 'CONVRT Studio is a founder-led creative video production studio at convrt.studio. It produces human-led UGC ads, SaaS and app videos, spokesperson videos and organic social video for businesses in English, Spanish, French and Arabic. It is run by its founder, Mohamed Doukkali Azizi, and operated as a self-employed professional registered in Spain.',
    profilesHeading: 'Official profiles',
    profilesIntro: 'These are the profiles that belong to CONVRT Studio and its founder.',
    profiles: {
      linkedin: { label: 'CONVRT Studio on LinkedIn', text: 'The company page.' },
      instagram: { label: 'CONVRT Studio on Instagram', text: '@convrtcreativestudio.' },
      founder: { label: 'Mohamed Doukkali Azizi on LinkedIn', text: 'The founder’s personal profile, not the company page.' },
    },
    clientHeading: 'Published client work',
    client: 'Two client projects are published as case studies: [[Graspo|/case-studies/graspo]] (organic social) and [[Elyon Dubai|/case-studies/elyon]] (paid creator-led ads). Results are specific to each client and period; they are not typical and not guaranteed.',
    assetsHeading: 'Brand assets',
    assetsIntro: 'The logo and the social sharing image below are the ones used on this website. When you refer to the company, please use the name “CONVRT Studio” and link to www.convrt.studio.',
    assets: { logo: 'Logo (SVG)', og: 'Social sharing image (PNG, 1200 × 630)' },
    closingHeading: 'Press and partnership enquiries',
    closing: (m) => `Write to ${m} or use the [[contact form|/contact]].`,
    aboutLink: 'About CONVRT Studio',
  },
  es: {
    badge: 'Prensa y datos de la empresa',
    h1: { lead: 'CONVRT Studio', accent: 'datos de la empresa' },
    intro: 'Los datos siguientes describen CONVRT Studio, el estudio de producción de vídeo creativo de convrt.studio. Son los mismos datos que se publican en todo este sitio web, reunidos en un solo lugar para periodistas, socios, directorios y cualquiera que necesite referirse a CONVRT Studio con precisión.',
    factsHeading: 'Datos de la empresa',
    labels: { name: 'Nombre oficial', website: 'Sitio web oficial', what: 'Qué es', services: 'Servicios', customers: 'Clientes', languages: 'Idiomas', production: 'Cómo produce', positioning: 'Posicionamiento', founder: 'Fundador', operator: 'Titular', pricing: 'Precios', contact: 'Contacto' },
    name: 'CONVRT Studio. Nombre corto: CONVRT.',
    website: 'www.convrt.studio. Es el sitio web oficial de CONVRT Studio; sus perfiles oficiales aparecen más abajo.',
    services: '[[Anuncios UGC en vídeo|/ugc-video-agency]], [[producción de vídeos para SaaS y aplicaciones|/saas-video-production]], [[vídeos Spokesperson|/spokesperson-video-production]] y [[vídeo orgánico para redes sociales|/social-media-video-production]].',
    languages: 'Inglés, español, francés y árabe. Otros idiomas bajo petición, según la disponibilidad de los creadores.',
    production: 'Estrategia creativa, guiones, selección de creadores, rodaje y edición en un solo estudio, con talento propio y creadores independientes. Personas reales ante la cámara, no avatares generados por IA.',
    positioning: 'Un estudio dirigido por su fundador y centrado en el contenido creativo orientado a resultados. Producción creativa, no compra de medios: CONVRT Studio no compra medios ni gestiona las cuentas publicitarias de sus clientes.',
    founderRole: 'Fundador',
    founderLinkLabel: 'LinkedIn',
    operator: 'La actividad se desarrolla como profesional autónomo registrado en España. Los datos del titular figuran en el [[aviso legal|/legal-notice]].',
    contact: (m) => `${m}, o el [[formulario de contacto|/contact]].`,
    boilerplateHeading: 'Descripción breve para prensa y directorios',
    boilerplate: 'CONVRT Studio es un estudio de producción de vídeo creativo dirigido por su fundador, en convrt.studio. Produce anuncios UGC con personas reales, vídeos para SaaS y aplicaciones, vídeos Spokesperson y vídeo orgánico para redes sociales para empresas, en inglés, español, francés y árabe. Lo dirige su fundador, Mohamed Doukkali Azizi, y la actividad se desarrolla como profesional autónomo registrado en España.',
    profilesHeading: 'Perfiles oficiales',
    profilesIntro: 'Estos son los perfiles que pertenecen a CONVRT Studio y a su fundador.',
    profiles: {
      linkedin: { label: 'CONVRT Studio en LinkedIn', text: 'La página de la empresa.' },
      instagram: { label: 'CONVRT Studio en Instagram', text: '@convrtcreativestudio.' },
      founder: { label: 'Mohamed Doukkali Azizi en LinkedIn', text: 'El perfil personal del fundador, no la página de la empresa.' },
    },
    clientHeading: 'Proyectos de clientes publicados',
    client: 'Dos proyectos de clientes están publicados como casos de éxito: [[Graspo|/case-studies/graspo]] (redes sociales orgánicas) y [[Elyon Dubai|/case-studies/elyon]] (anuncios de pago con creadores). Los resultados corresponden a cada cliente y periodo concretos; no representan resultados habituales ni están garantizados.',
    assetsHeading: 'Recursos de marca',
    assetsIntro: 'El logotipo y la imagen para compartir en redes que figuran abajo son los que se usan en este sitio web. Al referirte a la empresa, utiliza el nombre «CONVRT Studio» y enlaza a www.convrt.studio.',
    assets: { logo: 'Logotipo (SVG)', og: 'Imagen para compartir en redes (PNG, 1200 × 630)' },
    closingHeading: 'Prensa y propuestas de colaboración',
    closing: (m) => `Escribe a ${m} o usa el [[formulario de contacto|/contact]].`,
    aboutLink: 'Sobre CONVRT Studio',
  },
  fr: {
    badge: 'Presse et informations sur l’entreprise',
    h1: { lead: 'CONVRT Studio', accent: 'informations clés' },
    intro: 'Les informations ci-dessous décrivent CONVRT Studio, le studio de production vidéo créative de convrt.studio. Ce sont les mêmes informations que celles publiées sur l’ensemble de ce site, réunies au même endroit pour les journalistes, les partenaires, les annuaires et toute personne qui doit citer CONVRT Studio avec exactitude.',
    factsHeading: 'Informations sur l’entreprise',
    labels: { name: 'Nom officiel', website: 'Site officiel', what: 'De quoi s’agit-il', services: 'Services', customers: 'Clients', languages: 'Langues', production: 'Méthode de production', positioning: 'Positionnement', founder: 'Fondateur', operator: 'Exploitant', pricing: 'Tarifs', contact: 'Contact' },
    name: 'CONVRT Studio. Nom court : CONVRT.',
    website: 'www.convrt.studio. C’est le site officiel de CONVRT Studio ; ses profils officiels sont listés plus bas.',
    services: '[[Publicités vidéo UGC|/ugc-video-agency]], [[production vidéo pour les SaaS et les applications|/saas-video-production]], [[vidéos spokesperson|/spokesperson-video-production]] et [[vidéos organiques pour les réseaux sociaux|/social-media-video-production]].',
    languages: 'Anglais, espagnol, français et arabe. D’autres langues sont disponibles sur demande, selon la disponibilité des créateurs.',
    production: 'Stratégie créative, scripts, casting, tournage et montage au sein d’un même studio, avec des talents internes et des créateurs indépendants. De vraies personnes à l’écran, et non des avatars générés par l’IA.',
    positioning: 'Un studio dirigé par son fondateur, axé sur une création orientée performance. De la production créative, pas de l’achat média : CONVRT Studio n’achète pas d’espaces publicitaires et ne gère pas les comptes publicitaires de ses clients.',
    founderRole: 'Fondateur',
    founderLinkLabel: 'LinkedIn',
    operator: 'Activité exercée en tant que professionnel indépendant (autónomo) immatriculé en Espagne. Les coordonnées de l’exploitant figurent dans les [[mentions légales|/legal-notice]].',
    contact: (m) => `${m}, ou le [[formulaire de contact|/contact]].`,
    boilerplateHeading: 'Description courte pour la presse et les annuaires',
    boilerplate: 'CONVRT Studio est un studio de production vidéo créative dirigé par son fondateur, à convrt.studio. Il produit, pour les entreprises, des publicités UGC avec de vraies personnes, des vidéos pour les SaaS et les applications, des vidéos spokesperson et des vidéos organiques pour les réseaux sociaux, en anglais, en espagnol, en français et en arabe. Il est dirigé par son fondateur, Mohamed Doukkali Azizi, et l’activité est exercée en tant que professionnel indépendant immatriculé en Espagne.',
    profilesHeading: 'Profils officiels',
    profilesIntro: 'Voici les profils qui appartiennent à CONVRT Studio et à son fondateur.',
    profiles: {
      linkedin: { label: 'CONVRT Studio sur LinkedIn', text: 'La page de l’entreprise.' },
      instagram: { label: 'CONVRT Studio sur Instagram', text: '@convrtcreativestudio.' },
      founder: { label: 'Mohamed Doukkali Azizi sur LinkedIn', text: 'Le profil personnel du fondateur, et non la page de l’entreprise.' },
    },
    clientHeading: 'Réalisations clients publiées',
    client: 'Deux projets clients sont publiés sous forme d’études de cas : [[Graspo|/case-studies/graspo]] (réseaux sociaux organiques) et [[Elyon Dubai|/case-studies/elyon]] (publicités payantes portées par des créateurs). Ces résultats sont propres à chaque client et à la période concernée ; ils ne sont ni représentatifs ni garantis.',
    assetsHeading: 'Éléments de marque',
    assetsIntro: 'Le logo et l’image de partage sur les réseaux ci-dessous sont ceux utilisés sur ce site. Pour citer l’entreprise, merci d’utiliser le nom « CONVRT Studio » et de renvoyer vers www.convrt.studio.',
    assets: { logo: 'Logo (SVG)', og: 'Image de partage sur les réseaux (PNG, 1200 × 630)' },
    closingHeading: 'Presse et propositions de partenariat',
    closing: (m) => `Écrivez à ${m} ou utilisez le [[formulaire de contact|/contact]].`,
    aboutLink: 'À propos de CONVRT Studio',
  },
  ar: {
    badge: 'الصحافة وبيانات الشركة',
    h1: { lead: 'CONVRT Studio', accent: 'بيانات الشركة' },
    intro: 'تصف البيانات التالية CONVRT Studio، الاستوديو الإبداعي لإنتاج الفيديو على convrt.studio. وهي البيانات نفسها المنشورة في أنحاء هذا الموقع، مجمّعة في مكان واحد للصحفيين والشركاء والأدلة وكل من يحتاج إلى الإشارة إلى CONVRT Studio بدقة.',
    factsHeading: 'بيانات الشركة',
    labels: { name: 'الاسم الرسمي', website: 'الموقع الرسمي', what: 'ما هو؟', services: 'الخدمات', customers: 'العملاء', languages: 'اللغات', production: 'كيف ننتج؟', positioning: 'التموضع', founder: 'المؤسس', operator: 'الجهة المشغّلة', pricing: 'الأسعار', contact: 'التواصل' },
    name: 'CONVRT Studio. الاسم المختصر: CONVRT.',
    website: 'www.convrt.studio. هذا هو الموقع الرسمي لـ CONVRT Studio، وحساباته الرسمية مدرجة أدناه.',
    services: '[[إعلانات UGC بالفيديو|/ugc-video-agency]]، و[[إنتاج فيديوهات لمنصات SaaS والتطبيقات|/saas-video-production]]، و[[فيديوهات Spokesperson|/spokesperson-video-production]]، و[[فيديوهات المحتوى العضوي لمنصات التواصل الاجتماعي|/social-media-video-production]].',
    languages: 'الإنجليزية والإسبانية والفرنسية والعربية. تتوفر لغات أخرى عند الطلب، بحسب توفر صنّاع المحتوى.',
    production: 'الاستراتيجية الإبداعية، وكتابة النصوص، واختيار صنّاع المحتوى، والتصوير، والمونتاج في استوديو واحد، بمواهب من فريقنا وصنّاع محتوى مستقلين. أشخاص حقيقيون أمام الكاميرا، لا شخصيات مولّدة بالذكاء الاصطناعي.',
    positioning: 'استوديو يديره مؤسسه ويركّز على المحتوى الإبداعي الموجّه نحو الأداء. إنتاج إبداعي لا شراء مساحات إعلانية: لا يشتري CONVRT Studio مساحات إعلانية ولا يدير الحسابات الإعلانية لعملائه.',
    founderRole: 'المؤسس',
    founderLinkLabel: 'لينكدإن',
    operator: 'تُمارس الأنشطة بصفة مهني مستقل (autónomo) مسجّل في إسبانيا. وتجد بيانات الجهة المشغّلة في [[الإشعار القانوني|/legal-notice]].',
    contact: (m) => `${m}، أو [[نموذج التواصل|/contact]].`,
    boilerplateHeading: 'وصف مختصر للصحافة والأدلة',
    boilerplate: 'CONVRT Studio استوديو إبداعي لإنتاج الفيديو يديره مؤسسه، على convrt.studio. ينتج للشركات إعلانات UGC يقدمها أشخاص حقيقيون، وفيديوهات لمنصات SaaS والتطبيقات، وفيديوهات Spokesperson، ومحتوى فيديو عضويًا لمنصات التواصل الاجتماعي، بالإنجليزية والإسبانية والفرنسية والعربية. يديره مؤسسه Mohamed Doukkali Azizi، وتُمارس أنشطته بصفته مهنيًا مستقلًا مسجلًا في إسبانيا.',
    profilesHeading: 'الحسابات الرسمية',
    profilesIntro: 'هذه هي الحسابات التي تخص CONVRT Studio ومؤسسه.',
    profiles: {
      linkedin: { label: 'CONVRT Studio على لينكدإن', text: 'صفحة الشركة.' },
      instagram: { label: 'CONVRT Studio على إنستغرام', text: '@convrtcreativestudio.' },
      founder: { label: 'Mohamed Doukkali Azizi على لينكدإن', text: 'الصفحة الشخصية للمؤسس، وليست صفحة الشركة.' },
    },
    clientHeading: 'أعمال العملاء المنشورة',
    client: 'نشرنا مشروعين لعملاء في صورة دراستي حالة: [[Graspo|/case-studies/graspo]] (محتوى عضوي على منصات التواصل) و[[Elyon Dubai|/case-studies/elyon]] (إعلانات مدفوعة يقدمها صنّاع محتوى). النتائج خاصة بكل عميل وبفترة محددة، وليست نتائج معتادة ولا مضمونة.',
    assetsHeading: 'أصول العلامة التجارية',
    assetsIntro: 'الشعار وصورة المشاركة على منصات التواصل أدناه هما المستخدمان في هذا الموقع. عند الإشارة إلى الشركة، يُرجى استخدام الاسم «CONVRT Studio» وإضافة رابط إلى www.convrt.studio.',
    assets: { logo: 'الشعار (SVG)', og: 'صورة المشاركة على منصات التواصل (PNG، 1200 × 630)' },
    closingHeading: 'الصحافة وطلبات الشراكة',
    closing: (m) => `راسلنا على ${m} أو استخدم [[نموذج التواصل|/contact]].`,
    aboutLink: 'عن CONVRT Studio',
  },
}

/* The normalized content object of the press page for one language (shape: src/components/about/PressLayout.jsx). */
export function pressContent(locale) {
  const w = WORDS[locale] ?? WORDS.en
  const about = ABOUT[locale] ?? ABOUT.en
  const L = WORDS[locale] ? locale : 'en'
  const t = (s) => translate(L, s)
  return {
    badge: w.badge,
    h1: w.h1,
    intro: w.intro,
    facts: {
      heading: w.factsHeading,
      items: [
        { label: w.labels.name, text: w.name },
        { label: w.labels.website, text: w.website },
        { label: w.labels.what, text: t(ENTITY_DEFINITION) },
        { label: w.labels.services, text: w.services },
        { label: w.labels.customers, text: about.glance.items[1].text }, // the About page's own sentence, verbatim in each language
        { label: w.labels.languages, text: w.languages },
        { label: w.labels.production, text: `${w.production} ${about.glance.items[3].text}` }, // + the About page's "where we produce" sentence
        { label: w.labels.positioning, text: w.positioning },
        { label: w.labels.founder, text: `${founder.name}, ${w.founderRole}. [[${w.founderLinkLabel}|${FOUNDER_LINKEDIN_URL}]]` },
        { label: w.labels.operator, text: w.operator },
        { label: w.labels.pricing, text: pricingLine(L) },
        { label: w.labels.contact, text: w.contact(mail) },
      ],
    },
    boilerplate: { heading: w.boilerplateHeading, text: w.boilerplate },
    profiles: {
      heading: w.profilesHeading,
      intro: w.profilesIntro,
      items: [
        { ...w.profiles.linkedin, href: COMPANY_LINKEDIN_URL },
        { ...w.profiles.instagram, href: INSTAGRAM_URL },
        { ...w.profiles.founder, href: FOUNDER_LINKEDIN_URL },
      ],
    },
    experience: {
      heading: about.experience.heading,
      labels: about.experience.labels,
      disclaimer: `${about.experience.disclaimer} ${CLARIFIER[L]}`,
    },
    client: { heading: w.clientHeading, text: w.client },
    assets: {
      heading: w.assetsHeading,
      intro: w.assetsIntro,
      items: [
        { label: w.assets.logo, href: `${SITE_URL}${BRAND.logoPath}` },
        { label: w.assets.og, href: OG_IMAGE.url },
      ],
    },
    closing: { heading: w.closingHeading, text: w.closing(mail), aboutLink: w.aboutLink },
  }
}
