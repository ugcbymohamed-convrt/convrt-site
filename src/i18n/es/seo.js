/* SPANISH PAGE-LEVEL SEO: title, description and social copy per translated page, keyed by the ENGLISH base path.
   Same role as SITE_SEO in src/seo/siteSeo.js. Prices come from the business data (never retyped).

   Keyword → page decisions (see docs/multilingual-spanish-seo-map.md): every page has ONE distinct primary Spanish intent so the pages do not compete:
     /es/                                  agencia UGC (umbrella: UGC + presentador + redes sociales)
     /es/ugc-video-agency                  vídeos UGC para anuncios / producción de vídeos UGC
     /es/spokesperson-video-production     vídeos Spokesperson / portavoz
     /es/social-media-video-production     agencia de contenidos en vídeo para redes sociales
     /es/saas-video-production             producción de vídeos para SaaS y aplicaciones (owner naming, 2026-11-26; keyword targeting is for the SEO phase)
     /es/pricing                           tarifas UGC / precios de producción de vídeo
   Keyword Planner volumes are rounded, directional estimates, never precise demand. */

import { SPRINT, USAGE_RIGHTS } from '../../seo/businessKnowledge.js'
import { priceOf, formatPrice, isPricingApproved } from '../pricing.js'
import { localizeStat } from '../format.js'
import { GRASPO_METRICS } from '../../caseStudies/data.js'
import { ELYON_PROOF } from '../../content/ugcProof.js'

const es = (v) => localizeStat('es', v)
const graspoFigure = (label) => es(GRASPO_METRICS.find((m) => m.label === label).value)

/* Spanish share image. The default OG image (public/og/convrt-og.png) has ENGLISH text burned into it, so Spanish pages reuse it only until a Spanish version exists. Add
   public/og/convrt-og-es.png (1200x630 PNG, same layout; suggested text in docs/multilingual-spanish-release.md) and set this to true: every Spanish page then switches by itself.
   tests/i18n.test.mjs checks that the file exists, is 1200x630 PNG, whenever this is true. */
export const ES_OG_IMAGE_READY = false
export const ES_OG_IMAGE_PATH = '/og/convrt-og-es.png'

export const ES_OG_IMAGE_ALT = 'CONVRT Studio: creativos de alto rendimiento diseñados para convertir. Anuncios UGC, vídeos para SaaS y aplicaciones, vídeos Spokesperson y contenido orgánico para redes sociales.'

export const ES_SEO = {
  '/about': {
    title: 'Sobre CONVRT Studio | Estudio de producción de vídeo',
    description:
      'CONVRT Studio es un estudio creativo que une estrategia, creadores y producción de vídeo para crear contenido que capta la atención y mejora los resultados.',
  },
  '/press': {
    title: 'Datos de la empresa e información de prensa | CONVRT Studio',
    description:
      'Nombre oficial, sitio web, servicios, idiomas, fundador y perfiles verificados de CONVRT Studio, estudio de producción de vídeo dirigido por su fundador.',
  },
  '/contact': {
    title: 'Contacto | Cuéntanos tu proyecto | CONVRT Studio',
    description:
      'Cuéntanos tu proyecto: vídeos UGC, anuncios con spokesperson, contenido orgánico o un aliado creativo a largo plazo. Envía tu consulta o escríbenos por email.',
  },
  '/privacy': {
    title: 'Política de privacidad | CONVRT Studio',
    description:
      'Cómo CONVRT Studio recoge, utiliza y protege los datos personales en convrt.studio, y cómo controlar las cookies y tus datos.',
  },
  '/terms': {
    title: 'Términos y condiciones | CONVRT Studio',
    description:
      'Condiciones de uso del sitio web de CONVRT Studio y de sus ofertas gratuitas, y cómo se acuerdan los servicios de pago. Para empresas.',
  },
  '/legal-notice': {
    title: 'Aviso legal | CONVRT Studio',
    description:
      'Quién gestiona convrt.studio: el titular, el NIF, la dirección postal y los datos de contacto que exige la ley española, y cómo puede utilizarse el sitio web.',
  },
  '/': {
    title: 'Agencia de vídeos publicitarios para marcas | CONVRT Studio',
    description:
      'CONVRT Studio crea vídeos publicitarios, anuncios UGC y contenido para redes sociales. Estrategia creativa y producción de vídeo para marcas que quieren crecer.',
    ogTitle: 'CONVRT Studio: creativos de alto rendimiento que convierten',
    ogDescription: 'Anuncios UGC, vídeos Spokesperson, contenido orgánico y estrategia creativa, pensados para frenar el scroll y generar acción.',
  },
  '/ugc-video-agency': {
    title: 'Agencia UGC | Vídeos UGC para anuncios | CONVRT Studio',
    // The "desde X/mes" price appears only once the owner has approved the EUR amount; until then the description makes no price claim.
    description: isPricingApproved('es')
      ? `Agencia UGC: vídeos UGC para anuncios en redes sociales, de principio a fin. Paquetes desde ${formatPrice('es', priceOf('es', SPRINT.monthly))}/mes, con ${USAGE_RIGHTS.includedMonths} meses de derechos de uso mundiales incluidos.`
      : `Agencia UGC: vídeos UGC para anuncios en redes sociales, de principio a fin. Paquetes mensuales y puntuales, con ${USAGE_RIGHTS.includedMonths} meses de derechos de uso mundiales incluidos.`,
    ogTitle: 'CONVRT Studio: anuncios UGC pensados para redes sociales de pago',
    ogDescription: 'Anuncios UGC con creadores reales, producidos de principio a fin, con precios y derechos de uso transparentes.',
  },
  '/spokesperson-video-production': {
    title: 'Vídeos Spokesperson con presentador | CONVRT Studio',
    description:
      'Vídeos Spokesperson con presentadores humanos reales para webs, demos, apps y publicidad de pago. Producción multilingüe, del guion al montaje final.',
    ogTitle: 'CONVRT Studio: producción de vídeos Spokesperson con presentador profesional',
    ogDescription: 'Vídeos Spokesperson con presentador humano y multilingües para webs, demos de producto, apps y publicidad de pago, del guion al montaje final.',
  },
  '/social-media-video-production': {
    title: 'Agencia de contenidos para redes sociales | CONVRT Studio',
    description:
      'Vídeo corto para redes sociales orgánicas en Instagram, TikTok y Facebook: estrategia, grabación, edición, publicación y gestión de comunidad.',
    ogTitle: 'CONVRT Studio: producción y gestión de vídeo orgánico para redes sociales',
    ogDescription: 'Vídeos cortos con creadores reales para redes sociales orgánicas: estrategia, guion, grabación, edición, publicación y gestión de comunidad.',
  },
  '/saas-video-production': {
    title: 'Producción de vídeos para SaaS y apps | CONVRT Studio',
    description:
      'Vídeos para SaaS, software y apps: explicativos, demos de producto, vídeos animados y anuncios de rendimiento, del concepto a la entrega, con personas reales.',
    ogTitle: 'CONVRT Studio: producción de vídeos para marcas de SaaS, software y aplicaciones',
    ogDescription: 'Explicativos, demos de producto, vídeos animados y anuncios para empresas de SaaS, software y aplicaciones web y móviles, con estrategia, guion, presentadores, motion graphics y edición en un solo lugar.',
  },
  '/pricing': {
    title: 'Tarifas UGC y precios de producción de vídeo | CONVRT Studio',
    description:
      'Paquetes de UGC, anuncios en vídeo y contenido para redes sociales de CONVRT Studio: precios en euros, entregables, derechos de uso y política de revisiones.',
  },
  '/creator-showcase': {
    title: 'Ejemplos de vídeos UGC de creadores | CONVRT Studio',
    description:
      'Explora ejemplos de vídeos UGC de creadores independientes en e-commerce, SaaS, servicios y otros sectores. Descubre estilos y enfoques creativos distintos.',
    ogTitle: 'Creator Showcase de CONVRT Studio: ejemplos de vídeos UGC',
    ogDescription: 'Vídeos reales de creadores en e-commerce, SaaS, servicios y más. Ejemplos de creadores independientes.',
  },
  '/creative-growth-roadmap': {
    title: 'Hoja de ruta de crecimiento creativo gratuita | CONVRT Studio',
    description:
      'Solicita cinco conceptos publicitarios personalizados para tu marca. Ángulos creativos, hooks y recomendaciones de testeo de CONVRT Studio, presentados en una sesión estratégica gratuita.',
  },
  '/project-application': {
    title: 'Solicitud de proyecto | CONVRT Studio',
    description: 'Solicita un paquete de producción de CONVRT Studio. Cuéntanos sobre tu marca y tu proyecto: revisaremos tu solicitud y nos pondremos en contacto contigo para definir los próximos pasos.',
  },
  '/referrals': {
    title: 'Programa de recomendación | Recompensas con CONVRT Studio',
    description: 'Presenta marcas SaaS y e-commerce a CONVRT Studio y recibe una recompensa cuando se conviertan en clientes. Las marcas que recomiendas reciben una mejora creativa gratuita.',
  },
  '/risk-free-trial': {
    title: '1 vídeo gratis: prueba nuestra producción | CONVRT Studio',
    description:
      'Solicita un vídeo de prueba gratuito producido por CONVRT Studio, con dos variantes de hook. Cada solicitud se revisa y la oferta está sujeta a aprobación y a las condiciones del programa.',
  },
  // The two case studies (/es/case-studies is their duplicate default and canonicalises to /es/case-studies/graspo, so it has no entry of its own).
  // Figures come from the data modules, never retyped; the Elyon 5.28x keeps its "reported by the client" and "one video" qualifiers.
  '/case-studies/graspo': {
    title: `Caso de éxito Graspo: ${graspoFigure('Total Views')} visualizaciones | CONVRT Studio`,
    description: `Cómo CONVRT Studio construyó la presencia orgánica de Graspo en árabe: ${graspoFigure('Total Views')} visualizaciones, ${graspoFigure('Accounts Reached')} cuentas alcanzadas y ${graspoFigure('Unique Inbound Leads')} leads entrantes (ene.–jun. 2026).`,
    ogTitle: `Graspo × CONVRT Studio: de la experiencia en impresión a ${graspoFigure('Total Views')} de visualizaciones orgánicas y demanda cualificada en MENA`,
    ogDescription: 'Un caso de gestión de contenido en redes sociales: cómo una estrategia pensada en árabe desde el origen, la producción y la gestión de los contactos entrantes convirtieron a Graspo en un nombre reconocido en Arabia Saudí, Irak, Marruecos, Egipto y el resto de la región MENA.',
  },
  '/case-studies/elyon': {
    title: 'Caso de éxito Elyon: anuncios con creadores | CONVRT Studio',
    description: `Cómo CONVRT Studio creó un sistema de anuncios con creadores para Elyon Dubai: más de ${es(ELYON_PROOF.creativesProduced).replace('+', '')} creativos y un vídeo con un ROAS de ${es(ELYON_PROOF.roas)} según el cliente.`,
    ogTitle: 'Elyon Dubai × CONVRT Studio: creativos de rendimiento para una marca de fragancias de lujo',
    ogDescription: 'Anuncios con creadores, entrevistas en la calle y testeo creativo continuo, convertidos en compras y ROAS medibles para Elyon Dubai.',
  },
}
