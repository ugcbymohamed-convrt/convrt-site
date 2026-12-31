/* The multilingual blog infrastructure (Phase 5 revision): locale-specific routes and slugs, localized metadata, canonicals, genuine translation relationships, reciprocal hreflang
   between PUBLISHED translations only, BlogPosting data, draft/published states, sitemap, and no placeholder or empty indexable page.
   Every article below is a FIXTURE used only inside this test (in memory or in a temporary copy of the project): no article is ever added to src/content/blog. */
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { analyzeCollection } from '../src/lib/blog/content.js'
import { translationsOf, selectPublished, publishedIn, articlePath, relatedFor } from '../src/lib/blog/schema.js'
import { articleHead, articleJsonLd, articleAlternates, buildBlogSitemap, localizedBlogIndexHead } from '../src/lib/blog/seo.js'
import { allRoutePaths } from '../src/lib/routes/staticRoutes.js'
import { headParamsFor } from '../src/lib/routes/headFor.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')

const md = ({ title, status = 'published', date = '2026-01-10', group, noindex, extra = '' }) =>
  `---\ntitle: ${title}\nexcerpt: Fixture excerpt for ${title}.\ncategory: Creative Strategy\nstatus: ${status}\n${status === 'published' ? `author: Test Author\npublishedAt: ${date}\n` : ''}${group ? `translationGroup: ${group}\n` : ''}${noindex ? 'noindex: true\n' : ''}${extra}---\n## A heading\n\nFixture body.\n`

const FILES = [
  { filename: 'fixture-guide', locale: 'en', source: md({ title: 'Fixture guide', group: 'fixture-guide' }) },
  { filename: 'guia-de-prueba', locale: 'es', source: md({ title: 'Guía de prueba', date: '2026-01-12', group: 'fixture-guide' }) },
  { filename: 'guide-brouillon', locale: 'fr', source: md({ title: 'Guide brouillon', status: 'draft', group: 'fixture-guide' }) },
  { filename: 'guia-de-prueba', locale: 'ar', source: md({ title: 'دليل تجريبي', date: '2026-01-13' }) }, // same slug as the Spanish one: allowed, a slug is unique per language
]
const analyzed = () => analyzeCollection(FILES)
const metas = () => analyzed().analyzed.map((a) => a.meta)
const TODAY = '2026-06-01'

test('validation: four languages, a slug is unique per language, locale and translationGroup are on the metadata', () => {
  const { problems, analyzed: a } = analyzed()
  assert.deepEqual(problems, [])
  assert.deepEqual(a.map((x) => x.meta.locale), ['en', 'es', 'fr', 'ar'])
  assert.equal(a[1].meta.translationGroup, 'fixture-guide')
  assert.equal(a[1].meta.categoryLabel, 'Estrategia creativa', 'the category label is shown in the article language')
  assert.equal(a[0].meta.categoryLabel, 'Creative Strategy')
  const dup = analyzeCollection([FILES[1], { ...FILES[1], source: FILES[1].source }])
  assert.ok(dup.problems.some((p) => /duplicate slug "es\/guia-de-prueba"/.test(p)))
})

test('validation: two articles of the same language cannot share a translation group; a link must point at an article of its own language', () => {
  const two = analyzeCollection([FILES[1], { filename: 'otra-guia', locale: 'es', source: md({ title: 'Otra guía', group: 'fixture-guide' }) }])
  assert.ok(two.problems.some((p) => /translationGroup "fixture-guide" has more than one es article/.test(p)))
  const bad = analyzeCollection([{ ...FILES[1], source: FILES[1].source + '\nVer [otra](/es/blog/no-existe).\n' }])
  assert.ok(bad.problems.some((p) => /\/es\/blog\/no-existe points to an article that does not exist/.test(p)))
  const ok = analyzeCollection([FILES[1], { filename: 'otra-guia', locale: 'es', source: md({ title: 'Otra guía' }) + '\nVer [la guía](/es/blog/guia-de-prueba).\n' }])
  assert.deepEqual(ok.problems, [])
  const wrong = analyzeCollection([FILES[0], { filename: 'otra-guia', locale: 'es', source: md({ title: 'Otra guía' }) + '\nVer [la guía](/es/blog/fixture-guide).\n' }])
  assert.ok(wrong.problems.length, 'an English slug is not an es article')
  assert.ok(analyzeCollection([{ ...FILES[0], source: md({ title: 'X', extra: 'translationGroup: Bad Key\n' }) }]).problems.length)
})

test('genuine translations: only published, indexable members of a group; a draft, a future date, a noindex article or a lone article creates no relationship', () => {
  const all = metas()
  const [en, es, fr, ar] = all
  assert.deepEqual(translationsOf(es, all, TODAY).map((m) => m.locale), ['en', 'es'], 'the fr draft is not a translation yet')
  assert.deepEqual(translationsOf(en, all, TODAY).map((m) => m.locale), ['en', 'es'])
  assert.deepEqual(translationsOf(ar, all, TODAY), [], 'no group → no relationship (the Arabic article is not a translation of anything)')
  assert.deepEqual(translationsOf(en, all, '2026-01-11'), [], 'before the Spanish publication date the English article has no published translation')
  const lone = analyzeCollection([FILES[0]]).analyzed.map((a) => a.meta)
  assert.deepEqual(translationsOf(lone[0], lone, TODAY), [])
  const noidx = analyzeCollection([FILES[0], { ...FILES[1], source: md({ title: 'Guía', date: '2026-01-12', group: 'fixture-guide', noindex: true }) }]).analyzed.map((a) => a.meta)
  assert.deepEqual(translationsOf(noidx[0], noidx, TODAY), [])
  const withFr = analyzeCollection([...FILES.slice(0, 2), { ...FILES[2], source: md({ title: 'Guide', date: '2026-01-14', group: 'fixture-guide' }) }]).analyzed.map((a) => a.meta)
  assert.deepEqual(translationsOf(withFr[2], withFr, TODAY).map((m) => m.locale), ['en', 'es', 'fr'])
})

test('hreflang is reciprocal: every member of a published group carries the same set, with x-default on the English version', () => {
  const group = analyzeCollection([FILES[0], FILES[1], { ...FILES[2], source: md({ title: 'Guide', date: '2026-01-14', group: 'fixture-guide' }) }]).analyzed.map((a) => a.meta)
  const sets = group.map((m) => articleAlternates(translationsOf(m, group, TODAY)))
  const norm = (s) => JSON.stringify([...s].sort((a, b) => a.hreflang.localeCompare(b.hreflang)))
  assert.equal(new Set(sets.map(norm)).size, 1, 'identical annotation set on every page')
  assert.deepEqual(sets[0].map((s) => s.hreflang).sort(), ['en', 'es', 'fr-FR', 'x-default'])
  assert.equal(sets[0].find((s) => s.hreflang === 'x-default').href, 'https://www.convrt.studio/blog/fixture-guide')
  assert.equal(sets[0].find((s) => s.hreflang === 'es').href, 'https://www.convrt.studio/es/blog/guia-de-prueba')
  assert.deepEqual(articleAlternates([group[1]]), [], 'one member: none')
})

test('routes and slugs: /blog/<slug> for English, /<locale>/blog/<slug> for the others; a language gets a blog index only once it has a published article', () => {
  assert.equal(articlePath('a'), '/blog/a')
  assert.equal(articlePath('a', 'es'), '/es/blog/a')
  const published = selectPublished(metas(), TODAY)
  const paths = allRoutePaths(published)
  for (const p of ['/blog/fixture-guide', '/es/blog/guia-de-prueba', '/ar/blog/guia-de-prueba', '/es/blog', '/ar/blog']) assert.ok(paths.includes(p), p)
  for (const p of ['/fr/blog', '/fr/blog/guide-brouillon']) assert.ok(!paths.includes(p), `${p}: the draft and a language without articles get no route`)
  const none = allRoutePaths([])
  assert.ok(!none.includes('/es/blog') && !none.includes('/fr/blog'), 'no articles → no es/fr blog page')
  assert.ok(none.includes('/ar/blog') && none.includes('/blog'), 'the existing English and Arabic indexes are unchanged')
  assert.equal(allRoutePaths(['my-article']).filter((p) => p === '/blog/my-article').length, 1, 'plain English slugs still work')
})

test('head: localized article metadata, own canonical, hreflang, BlogPosting with author, dates and inLanguage; the Arabic article is RTL', () => {
  const all = selectPublished(metas(), TODAY)
  const es = all.find((m) => m.locale === 'es')
  const head = headParamsFor('/es/blog/guia-de-prueba', all)
  assert.equal(head.url, 'https://www.convrt.studio/es/blog/guia-de-prueba')
  assert.equal(head.lang, 'es')
  assert.equal(head.robots, 'index, follow')
  assert.ok(head.title.endsWith('Blog de CONVRT Studio'))
  assert.deepEqual(head.alternates.map((a) => a.hreflang).sort(), ['en', 'es', 'x-default'])
  const posting = head.jsonLd.find((n) => n['@type'] === 'BlogPosting')
  assert.equal(posting.inLanguage, 'es')
  assert.equal(posting.author.name, 'Test Author')
  assert.equal(posting.datePublished, '2026-01-12')
  assert.equal(posting.dateModified, '2026-01-12', 'no modification date is invented: it equals the publication date unless updatedAt is set')
  assert.equal(posting.articleSection, 'Estrategia creativa')
  const crumbs = head.jsonLd.find((n) => n['@type'] === 'BreadcrumbList').itemListElement
  assert.deepEqual(crumbs.map((c) => c.name), ['Inicio', 'Blog', 'Guía de prueba'])
  assert.equal(crumbs[1].item, 'https://www.convrt.studio/es/blog')
  const ar = headParamsFor('/ar/blog/guia-de-prueba', all)
  assert.equal(ar.dir, 'rtl')
  assert.equal(ar.alternates, undefined, 'an article outside any translation group has no hreflang')
  assert.equal(articleHead(es, []).alternates, undefined)
  const en = headParamsFor('/blog/fixture-guide', all)
  assert.deepEqual(en.alternates.map((a) => a.hreflang).sort(), ['en', 'es', 'x-default'])
  assert.equal(articleJsonLd(all.find((m) => m.locale === 'en'))[0].inLanguage, 'en', 'English BlogPosting declares its language too (1 Dec 2026)')
  assert.throws(() => headParamsFor('/fr/blog/guide-brouillon', all), /no published fr article/)
})

test('index heads: a language index is noindex while the blog is not indexable, and never lists another language', () => {
  const all = selectPublished(metas(), TODAY)
  const idx = localizedBlogIndexHead('es', publishedIn(all, 'es', TODAY))
  assert.equal(idx.url, 'https://www.convrt.studio/es/blog')
  assert.equal(idx.robots, 'noindex, follow')
  assert.deepEqual(publishedIn(all, 'es', TODAY).map((m) => m.slug), ['guia-de-prueba'])
  assert.deepEqual(relatedFor(all.find((m) => m.locale === 'es'), all).map((m) => m.locale), [], 'related articles never cross languages')
})

test('sitemap-blog.xml: published indexable articles of every language with the same alternates as the pages; no draft, no noindex, no empty index', () => {
  const all = metas()
  const xml = buildBlogSitemap(selectPublished(all, TODAY), { allMetas: all })
  assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'))
  assert.ok(xml.includes('<loc>https://www.convrt.studio/blog/fixture-guide</loc>'))
  assert.ok(xml.includes('<loc>https://www.convrt.studio/es/blog/guia-de-prueba</loc>'))
  assert.ok(xml.includes('<loc>https://www.convrt.studio/ar/blog/guia-de-prueba</loc>'))
  assert.ok(xml.includes('hreflang="es" href="https://www.convrt.studio/es/blog/guia-de-prueba"'))
  assert.ok(!xml.includes('guide-brouillon') && !xml.includes('/fr/blog'))
  assert.ok(!/<loc>[^<]*\/blog<\/loc>/.test(xml), 'index pages are listed only when the blog is indexable (BLOG_INDEXABLE)')
  const on = buildBlogSitemap(selectPublished(all, TODAY), { allMetas: all, indexable: true })
  assert.ok(on.includes('<loc>https://www.convrt.studio/es/blog</loc>') && on.includes('<loc>https://www.convrt.studio/ar/blog</loc>') && !on.includes('<loc>https://www.convrt.studio/fr/blog</loc>'))
  const empty = buildBlogSitemap([], { indexable: false })
  assert.ok(!empty.includes('<url>') && !empty.includes('xmlns:xhtml'))
})

/* English articles the owner supplied for review (docs/blog-publishing.md); add a file name here only when the owner hands over the article. */
const APPROVED_ARTICLES = {
  '': ['how-much-does-a-ugc-video-cost.md', 'ugc-usage-rights.md', 'creative-testing-playbook.md', 'how-to-choose-a-ugc-agency.md', 'ugc-agency-vs-freelance-creators.md', 'video-advertising-statistics-2026.md', 'ai-ugc-vs-human-creators.md', 'ugc-whitelisting.md', 'creative-fatigue.md', 'saas-explainer-video-vs-product-demo.md', 'multilingual-ugc-ads.md', 'ugc-brief-template.md', 'why-ugc-ads-arent-converting.md', 'ugc-vs-influencer-marketing.md', 'how-to-find-ugc-creators.md', 'best-ugc-platforms-for-brands.md', 'ugc-video-production-timeline.md', 'saas-product-demo-video-script.md', 'app-video-ads-creative-guide.md', 'ugc-vs-spokesperson-videos.md', 'ecommerce-product-demo-videos.md', 'organic-social-vs-paid-video-ads.md', 'video-ad-hooks.md', 'b2b-saas-video-ads.md', 'video-ad-deliverables-checklist.md', 'customer-testimonial-videos.md', 'in-house-vs-outsourced-social-video.md', 'sending-products-to-ugc-creators.md', 'saas-onboarding-videos.md', 'music-licensing-for-video-ads.md', 'youtube-video-ad-sequencing.md', 'monthly-short-form-video-production-plan.md', 'faceless-ugc-ads.md', 'app-store-preview-video-production.md', 'ad-creative-reporting-template.md', 'video-ad-claims-evidence-checklist.md', 'product-launch-video-campaign.md', 'landing-page-videos-after-ads.md', 'saas-screen-recording-demo-environment.md', 'saas-sales-enablement-videos.md', 'video-ad-length-guide.md', 'ugc-raw-footage-buyers-guide.md', 'google-merchant-center-product-videos.md', 'accessible-marketing-video-production.md', 'google-play-listing-experiments-video.md', 'video-creative-review-approval-workflow.md', 'retargeting-video-ads-creative-planning.md', 'build-trust-new-online-store-without-reviews.md', 'meta-ad-looks-different-after-publishing.md', 'reels-vs-carousels-attract-buyers.md', 'saas-homepage-video-vs-interactive-demo.md', 'viral-reels-not-driving-website-traffic.md', 'show-product-bundle-contents.md', 'performance-max-wrong-video-assets.md', 'static-vs-video-ad-testing.md', 'meta-ad-comments-when-changing-video.md', 'meta-outbound-clicks-vs-website-visits.md', 'add-to-cart-but-no-sales-ad-diagnosis.md', 'dubai-message-ads-qualified-inquiries.md', 'choose-first-product-to-advertise.md', 'instagram-trial-reel-sharing-decision.md', 'organic-social-content-growth-stalled-audit.md', 'saas-demo-diy-vs-specialist-production.md', 'founder-led-content-without-founder-on-camera.md', 'app-store-localisation-metadata-screenshots-previews.md', 'product-page-video-vs-watch-page-seo.md', 'polish-saas-screen-recording-without-fake-ui.md', 'how-to-choose-saas-video-production-agency.md', 'meta-reports-more-purchases-than-orders.md', 'meta-purchase-event-no-ad-conversion.md', 'product-videos-mobile-store-performance.md', 'desktop-software-vertical-video-readable-ui.md', 'animate-product-photos-vs-real-footage.md', 'in-house-creative-team-vs-ugc-agency.md', 'repurpose-existing-footage-social-posts.md', 'saas-signups-no-activation-welcome-video.md', 'webinar-podcast-clipping-workflow.md', 'product-gallery-images-by-colour-variant.md', 'google-ads-lead-quality-crm-diagnosis.md', 'evaluate-ads-low-qualified-lead-volume.md', 'demand-gen-incrementality-new-demand.md', 'saas-explainer-video-cost.md', 'ugc-ads-project-vs-monthly-retainer-cost.md', 'creative-agency-vs-media-buyer-procurement.md', 'b2b-saas-ugc-technical-buyer-credibility.md', 'saas-demo-video-maintenance-patch-or-reshoot.md', 'one-vs-multiple-ugc-creators-first-budget.md', 'write-natural-ugc-video-scripts.md', 'manufacturer-b2b-video-what-to-film.md', 'monthly-reels-package-cost-spain.md', 'show-price-in-video-ad-test.md', 'customer-reviews-to-video-ad-concepts.md', 'professional-spokesperson-video-cost.md', 'ugc-agency-paid-pilot-scorecard.md', 'switch-video-agencies-creative-handover.md', 'amazon-listing-vs-sponsored-brands-video.md', 'saas-trade-show-booth-demo-video.md', 'software-integration-product-demo-video.md', 'product-update-video-announcement.md', 'app-ads-custom-store-product-pages.md', 'what-to-film-service-business-video-ads.md', 'budget-multilingual-video-ads.md', 'side-by-side-product-comparison-video.md', 'video-ad-discount-gift-free-shipping.md', 'post-purchase-first-order-videos.md', 'product-videos-ecommerce-emails.md', 'software-migration-demo-video.md', 'meta-ad-library-competitor-video-analysis.md', 'linkedin-video-founder-profile-vs-company-page.md', 'b2b-explainer-motion-design-vs-live-action.md', 'saas-demo-to-three-video-ads.md', 'product-gifting-vs-paid-ugc-launch.md', 'saudi-video-ad-dialect-vs-standard-arabic.md', 'video-ad-retention-after-hook-edit-diagnosis.md', 'saas-demo-presenter-vs-voiceover.md', 'plan-month-reels-one-filming-day.md', 'skincare-ugc-brief-sunscreen-under-makeup.md', 'saudi-ramadan-eid-retail-video-ads.md', 'two-person-ugc-ad-extra-cost.md', 'saas-video-ads-free-trial-vs-demo-cta.md', 'shopify-professional-product-video-cost.md', 'uk-tiktok-shop-affiliate-vs-commissioned-video.md', 'skippable-youtube-ad-brand-timing.md', 'ugc-creator-flat-fee-vs-performance-bonus.md', 'website-demo-video-low-play-rate.md', 'support-question-video-tutorial-prioritisation.md', 'kickstarter-video-prototype-proof.md', 'first-snapchat-ad-saudi-brand-shot-list.md', 'arabic-app-demo-right-to-left-filming.md', 'saas-demo-video-before-sales-call.md', 'wholesale-collection-video-retail-buyers.md', 'sold-out-product-video-ads-reuse.md', 'b2b-video-sales-letter-vs-explainer.md', 'bilingual-brand-one-or-two-instagram-accounts.md', 'film-clothing-fit-across-sizes.md', 'software-demo-procurement-evaluation.md', 'saas-waitlist-video-product-reveal.md', 'youtube-demo-audio-tracks-vs-localised-videos.md', 'b2b-video-proof-confidential-client-work.md', 'dubai-hotel-room-video-production.md', 'adapt-meta-video-ad-for-youtube.md', 'app-win-back-video-ads.md'],
  es: ['cuanto-cuesta-video-ugc.md', 'ugc-usage-rights.md', 'guia-creative-testing.md', 'como-elegir-agencia-ugc.md', 'agencia-ugc-vs-creadores-freelance.md', 'estadisticas-publicidad-video-2026.md', 'ugc-ia-vs-creadores-humanos.md', 'whitelisting-ugc.md', 'fatiga-creativa.md', 'video-explicativo-saas-vs-demo-producto.md', 'anuncios-ugc-multilingues.md', 'plantilla-brief-ugc.md', 'por-que-anuncios-ugc-no-convierten.md', 'ugc-vs-marketing-influencers.md', 'como-encontrar-creadores-ugc.md', 'mejores-plataformas-ugc-para-marcas.md', 'plazos-produccion-videos-ugc.md', 'guion-video-demo-saas.md', 'videos-publicitarios-apps.md', 'ugc-vs-videos-con-presentador.md', 'videos-demo-producto-ecommerce.md', 'videos-organicos-vs-anuncios-de-pago.md', 'hooks-anuncios-video.md', 'anuncios-video-saas-b2b.md', 'entregables-anuncios-video.md', 'videos-testimonios-clientes.md', 'produccion-video-redes-interna-externalizada.md', 'envio-productos-creadores-ugc.md', 'videos-onboarding-saas.md', 'licencias-musica-anuncios-video.md', 'secuenciacion-anuncios-video-youtube.md', 'plan-mensual-produccion-videos-cortos.md', 'anuncios-ugc-sin-mostrar-cara.md', 'produccion-video-vista-previa-app-store.md', 'plantilla-informes-creativos-publicitarios.md', 'checklist-pruebas-afirmaciones-anuncios-video.md', 'campana-video-lanzamiento-producto.md', 'videos-landing-pages-despues-anuncios.md', 'grabacion-pantalla-saas-entorno-demo.md', 'videos-apoyo-ventas-saas.md', 'duracion-anuncios-video.md', 'material-bruto-ugc-guia-marcas.md', 'videos-producto-google-merchant-center.md', 'produccion-videos-marketing-accesibles.md', 'experimentos-fichas-google-play-video.md', 'proceso-revision-aprobacion-creativos-video.md', 'anuncios-video-retargeting-planificacion.md', 'anuncio-meta-diferente-despues-publicar.md', 'generar-confianza-tienda-online-sin-resenas.md', 'portada-saas-video-vs-demo-interactiva.md', 'reels-virales-no-generan-trafico-web.md', 'reels-vs-carruseles-atraer-compradores.md', 'mostrar-contenido-pack-productos.md', 'performance-max-video-equivocado.md', 'pruebas-anuncios-estaticos-vs-video.md', 'comentarios-anuncios-meta-cambiar-video.md', 'clics-salientes-meta-vs-visitas-web.md', 'anaden-carrito-no-compran-diagnostico-anuncios.md', 'anuncios-mensajes-dubai-consultas-cualificadas.md', 'elegir-primer-producto-anunciar.md', 'cuando-compartir-reels-prueba-instagram.md', 'diagnostico-estancamiento-contenido-organico.md', 'demo-saas-interna-o-especialista.md', 'contenido-fundador-sin-aparecer-en-camara.md', 'localizacion-app-store-metadatos-capturas-previews.md', 'seo-video-ficha-producto-vs-pagina-video.md', 'mejorar-grabacion-pantalla-saas-sin-inventar-interfaz.md', 'como-elegir-agencia-produccion-video-saas.md', 'meta-registra-mas-compras-que-pedidos.md', 'meta-evento-compra-sin-conversion-anuncio.md', 'videos-producto-rendimiento-tienda-movil.md', 'software-escritorio-video-vertical-interfaz-legible.md', 'animar-fotos-producto-vs-video-real.md', 'equipo-creativo-interno-vs-agencia-ugc.md', 'flujo-edicion-clips-webinars-podcasts.md', 'registros-saas-sin-activacion-video-bienvenida.md', 'reutilizar-grabaciones-publicaciones-redes-sociales.md', 'imagenes-producto-por-variante-color.md', 'calidad-leads-google-ads-crm.md', 'evaluar-anuncios-pocos-leads-cualificados.md', 'incrementalidad-demand-gen-nueva-demanda.md', 'precio-video-explicativo-saas.md', 'coste-ugc-proyecto-cuota-mensual.md', 'agencia-creativa-vs-media-buyer-contratacion.md', 'ugc-saas-b2b-credibilidad-comprador-tecnico.md', 'coste-actualizar-demo-saas-parche-o-rodaje.md', 'presupuesto-uno-o-varios-creadores-ugc.md', 'escribir-guiones-ugc-naturales.md', 'videos-b2b-fabricantes-que-grabar.md', 'precio-pack-mensual-reels-espana.md', 'mostrar-precio-anuncio-video-test.md', 'convertir-resenas-clientes-conceptos-video-publicitario.md', 'precio-video-profesional-presentador.md', 'evaluar-agencia-ugc-proyecto-piloto.md', 'cambiar-agencia-video-traspaso-creativos.md', 'video-ficha-amazon-vs-sponsored-brands.md', 'video-demo-saas-stand-feria.md', 'video-demo-integracion-software.md', 'anunciar-novedades-producto-video.md', 'anuncios-app-fichas-personalizadas-tiendas.md', 'que-grabar-anuncios-empresa-servicios.md', 'presupuesto-anuncios-video-multilingues.md', 'video-comparativa-productos-fiable.md', 'video-anuncio-descuento-regalo-envio-gratis.md', 'videos-poscompra-primer-pedido.md', 'videos-producto-emails-ecommerce.md', 'video-demo-migracion-software.md', 'biblioteca-anuncios-meta-analisis-video-competidores.md', 'linkedin-video-perfil-fundador-pagina-empresa.md', 'video-explicativo-b2b-motion-graphics-rodaje.md', 'convertir-demo-saas-tres-anuncios-video.md', 'gifting-vs-ugc-remunerado-lanzamiento-producto.md', 'anuncios-video-arabe-saudi-dialectal-o-estandar.md', 'retencion-anuncio-video-despues-gancho.md', 'demo-saas-presentador-o-voz-en-off.md', 'planificar-mes-reels-un-dia-rodaje.md', 'brief-ugc-cosmetica-protector-solar-maquillaje.md', 'videos-publicitarios-ramadan-eid-comercios-saudi.md', 'coste-adicional-anuncio-ugc-dos-personas.md', 'anuncios-video-saas-cta-prueba-gratuita-demo.md', 'coste-video-profesional-producto-shopify.md', 'tiktok-shop-reino-unido-afiliados-videos-encargo.md', 'cuando-mostrar-marca-anuncio-youtube-saltable.md', 'tarifa-fija-creador-ugc-vs-bonus-rendimiento.md', 'pocas-reproducciones-video-demo-web.md', 'priorizar-preguntas-soporte-tutoriales-video.md', 'video-kickstarter-demostracion-prototipo.md', 'primer-anuncio-snapchat-arabia-saudi-plan-rodaje.md', 'grabar-demo-app-arabe-interfaz-derecha-izquierda.md', 'video-demo-saas-antes-llamada-comercial.md', 'video-coleccion-mayorista-compradores-minoristas.md', 'producto-agotado-reutilizar-anuncios-video.md', 'carta-ventas-video-vs-video-explicativo-b2b.md', 'marca-bilingue-una-o-dos-cuentas-instagram.md', 'grabar-ajuste-ropa-distintas-tallas.md', 'grabar-demo-software-evaluacion-compra.md', 'video-lista-espera-saas-que-mostrar-producto.md', 'demo-youtube-pistas-audio-vs-videos-localizados.md', 'demostrar-trabajo-b2b-video-clientes-confidenciales.md', 'produccion-video-habitaciones-hotel-dubai.md', 'adaptar-anuncio-video-meta-youtube.md', 'anuncios-video-app-recuperar-suscriptores.md'],
  fr: ['combien-coute-video-ugc.md', 'ugc-usage-rights.md', 'guide-tests-creatifs-publicitaires.md', 'comment-choisir-agence-ugc.md', 'agence-ugc-vs-createurs-freelances.md', 'statistiques-publicite-video-2026.md', 'ugc-ia-vs-createurs-humains.md', 'whitelisting-ugc.md', 'fatigue-creative-publicitaire.md', 'video-explicative-saas-vs-demo-produit.md', 'publicites-ugc-multilingues.md', 'modele-brief-ugc.md', 'pourquoi-publicites-ugc-ne-convertissent-pas.md', 'ugc-vs-marketing-influence.md', 'comment-trouver-createurs-ugc.md', 'meilleures-plateformes-ugc-marques.md', 'delai-production-video-ugc.md', 'script-video-demo-saas.md', 'publicites-video-applications.md', 'ugc-vs-video-presentateur.md', 'videos-demonstration-produit-ecommerce.md', 'videos-organiques-vs-publicites-payantes.md', 'accroches-publicitaires-video.md', 'publicites-video-saas-b2b.md', 'livrables-publicitaires-video.md', 'videos-temoignages-clients.md', 'production-video-sociale-interne-externalisee.md', 'envoyer-produits-createurs-ugc.md', 'videos-onboarding-saas.md', 'licences-musique-publicites-video.md', 'sequencage-publicites-video-youtube.md', 'plan-mensuel-production-videos-courtes.md', 'publicites-ugc-sans-visage.md', 'production-video-apercu-app-store.md', 'modele-reporting-creas-publicitaires.md', 'checklist-preuves-allegations-publicitaires-video.md', 'campagne-video-lancement-produit.md', 'videos-landing-pages-apres-publicites.md', 'capture-ecran-video-saas-environnement-demo.md', 'videos-aide-vente-saas.md', 'duree-publicite-video.md', 'rushes-ugc-guide-achat.md', 'videos-produit-google-merchant-center.md', 'production-videos-marketing-accessibles.md', 'tests-fiches-google-play-video.md', 'processus-validation-creas-video.md', 'publicites-video-retargeting-planification.md', 'accueil-saas-video-vs-demo-interactive.md', 'confiance-nouvelle-boutique-sans-avis.md', 'publicite-meta-differente-apres-publication.md', 'reels-viraux-peu-trafic-site-web.md', 'reels-vs-carrousels-attirer-acheteurs.md', 'montrer-contenu-lot-produits.md', 'performance-max-mauvaise-video.md', 'tests-publicites-statiques-vs-video.md', 'commentaires-meta-changement-video.md', 'clics-sortants-meta-vs-visites-site.md', 'ajouts-panier-sans-ventes-diagnostic-publicite.md', 'publicites-messages-dubai-demandes-qualifiees.md', 'choisir-premier-produit-a-promouvoir.md', 'quand-partager-reel-essai-instagram.md', 'audit-stagnation-contenu-organique.md', 'demo-saas-interne-ou-specialiste.md', 'contenu-fondateur-sans-apparaitre-camera.md', 'localisation-app-store-metadonnees-captures-apercus.md', 'seo-video-fiche-produit-page-visionnage.md', 'ameliorer-capture-video-saas-sans-fausse-interface.md', 'choisir-agence-production-video-saas.md', 'meta-plus-achats-que-commandes.md', 'meta-evenement-achat-sans-conversion-publicitaire.md', 'videos-produit-performance-boutique-mobile.md', 'logiciel-bureau-video-verticale-interface-lisible.md', 'animation-photos-produit-ou-video-reelle.md', 'equipe-creative-interne-ou-agence-ugc.md', 'inscriptions-saas-sans-activation-video-bienvenue.md', 'processus-montage-clips-webinaires-podcasts.md', 'reutiliser-rushes-publications-reseaux-sociaux.md', 'images-produit-par-variante-couleur.md', 'qualite-leads-google-ads-crm.md', 'evaluer-publicites-peu-leads-qualifies.md', 'incrementalite-demand-gen-nouvelle-demande.md', 'prix-video-explicative-saas.md', 'cout-ugc-projet-forfait-mensuel.md', 'agence-creative-media-buyer-achat-prestations.md', 'ugc-saas-b2b-credibilite-acheteur-technique.md', 'cout-maintenance-demo-saas-retouche-retournage.md', 'budget-un-ou-plusieurs-createurs-ugc.md', 'ecrire-scripts-ugc-naturels.md', 'video-b2b-industrie-que-filmer.md', 'prix-forfait-mensuel-reels-espagne.md', 'afficher-prix-video-publicitaire-test.md', 'avis-clients-concepts-publicites-video.md', 'prix-video-presentateur-professionnel.md', 'tester-agence-ugc-projet-pilote.md', 'changer-agence-video-passation-creatifs.md', 'video-fiche-amazon-vs-sponsored-brands.md', 'video-demo-saas-stand-salon-professionnel.md', 'video-demonstration-integration-logicielle.md', 'annoncer-mise-a-jour-produit-video.md', 'publicites-app-fiches-store-personnalisees.md', 'que-filmer-publicite-entreprise-services.md', 'budget-publicites-video-multilingues.md', 'video-comparative-produits-fiable.md', 'publicite-video-remise-cadeau-livraison-gratuite.md', 'videos-post-achat-premiere-commande.md', 'videos-produit-emails-ecommerce.md', 'video-demo-migration-logicielle.md', 'bibliotheque-publicitaire-meta-analyse-videos-concurrents.md', 'linkedin-video-profil-fondateur-ou-page-entreprise.md', 'video-explicative-b2b-motion-design-ou-prise-de-vues.md', 'transformer-demo-saas-en-trois-publicites-video.md', 'gifting-ou-ugc-remunere-lancement-produit.md', 'publicite-video-arabe-saoudien-dialectal-ou-standard.md', 'retention-publicite-video-apres-accroche-montage.md', 'demo-saas-presentateur-ou-voix-off.md', 'planifier-mois-reels-journee-tournage.md', 'brief-ugc-cosmetique-protection-solaire-maquillage.md', 'videos-publicitaires-ramadan-aid-commerces-saoudiens.md', 'surcout-publicite-ugc-deux-personnes.md', 'publicites-video-saas-cta-essai-gratuit-demo.md', 'rentabilite-video-produit-professionnelle-shopify.md', 'tiktok-shop-uk-video-affiliee-ou-commandee.md', 'quand-montrer-marque-publicite-youtube-desactivable.md', 'remuneration-createur-ugc-forfait-prime-performance.md', 'faible-taux-lecture-video-demo-site-web.md', 'prioriser-questions-support-client-tutoriels-video.md', 'video-kickstarter-demonstration-prototype.md', 'premiere-publicite-snapchat-arabie-saoudite.md', 'filmer-demo-application-arabe-interface-droite-gauche.md', 'video-demo-saas-avant-rendez-vous-commercial.md', 'video-collection-grossiste-acheteurs-revendeurs.md', 'rupture-stock-produit-reutiliser-publicites-video.md', 'video-vente-b2b-ou-video-explicative-courte.md', 'marque-bilingue-un-ou-deux-comptes-instagram.md', 'filmer-rendu-vetement-plusieurs-tailles.md', 'demo-logicielle-evaluation-fournisseurs.md', 'video-liste-attente-saas-que-montrer-produit.md', 'demo-youtube-pistes-audio-videos-localisees.md', 'prouver-travail-b2b-video-clients-confidentiels.md', 'production-video-chambres-hotel-dubai.md', 'adapter-publicite-video-meta-youtube.md', 'publicites-video-application-reconquerir-abonnes.md'],
  ar: ['ugc-video-pricing.md', 'ugc-usage-rights.md', 'creative-testing-playbook.md', 'how-to-choose-a-ugc-agency.md', 'ugc-agency-vs-freelance-creators.md', 'video-advertising-statistics-2026.md', 'ai-ugc-vs-human-creators.md', 'ugc-whitelisting.md', 'creative-fatigue.md', 'saas-explainer-video-vs-product-demo.md', 'multilingual-ugc-ads.md', 'ugc-brief-template.md', 'why-ugc-ads-arent-converting.md', 'ugc-vs-influencer-marketing.md', 'how-to-find-ugc-creators.md', 'best-ugc-platforms-for-brands.md', 'ugc-video-production-timeline.md', 'saas-product-demo-video-script.md', 'app-video-ads-creative-guide.md', 'ugc-vs-spokesperson-videos.md', 'ecommerce-product-demo-videos.md', 'organic-social-vs-paid-video-ads.md', 'video-ad-hooks.md', 'b2b-saas-video-ads.md', 'video-ad-deliverables-checklist.md', 'customer-testimonial-videos.md', 'in-house-vs-outsourced-social-video.md', 'sending-products-to-ugc-creators.md', 'saas-onboarding-videos.md', 'music-licensing-for-video-ads.md', 'youtube-video-ad-sequencing.md', 'monthly-short-form-video-production-plan.md', 'faceless-ugc-ads.md', 'app-store-preview-video-production.md', 'ad-creative-reporting-template.md', 'video-ad-claims-evidence-checklist.md', 'product-launch-video-campaign.md', 'landing-page-videos-after-ads.md', 'saas-screen-recording-demo-environment.md', 'saas-sales-enablement-videos.md', 'video-ad-length-guide.md', 'ugc-raw-footage-buyers-guide.md', 'google-merchant-center-product-videos.md', 'accessible-marketing-video-production.md', 'google-play-listing-experiments-video.md', 'video-creative-review-approval-workflow.md', 'retargeting-video-ads-creative-planning.md', 'build-trust-new-online-store-without-reviews.md', 'meta-ad-looks-different-after-publishing.md', 'reels-vs-carousels-attract-buyers.md', 'saas-homepage-video-vs-interactive-demo.md', 'viral-reels-not-driving-website-traffic.md', 'show-product-bundle-contents.md', 'performance-max-wrong-video-assets.md', 'static-vs-video-ad-testing.md', 'meta-ad-comments-when-changing-video.md', 'meta-outbound-clicks-vs-website-visits.md', 'add-to-cart-but-no-sales-ad-diagnosis.md', 'dubai-message-ads-qualified-inquiries.md', 'choose-first-product-to-advertise.md', 'instagram-trial-reel-sharing-decision.md', 'organic-social-content-growth-stalled-audit.md', 'saas-demo-diy-vs-specialist-production.md', 'founder-led-content-without-founder-on-camera.md', 'app-store-localisation-metadata-screenshots-previews.md', 'product-page-video-vs-watch-page-seo.md', 'polish-saas-screen-recording-without-fake-ui.md', 'how-to-choose-saas-video-production-agency.md', 'meta-reports-more-purchases-than-orders.md', 'meta-purchase-event-no-ad-conversion.md', 'product-videos-mobile-store-performance.md', 'desktop-software-vertical-video-readable-ui.md', 'animate-product-photos-vs-real-footage.md', 'in-house-creative-team-vs-ugc-agency.md', 'repurpose-existing-footage-social-posts.md', 'saas-signups-no-activation-welcome-video.md', 'webinar-podcast-clipping-workflow.md', 'product-gallery-images-by-colour-variant.md', 'google-ads-lead-quality-crm-diagnosis.md', 'evaluate-ads-low-qualified-lead-volume.md', 'demand-gen-incrementality-new-demand.md', 'saas-explainer-video-cost.md', 'ugc-ads-project-monthly-retainer-cost-ar.md', 'creative-agency-media-buyer-procurement-ar.md', 'b2b-saas-ugc-technical-credibility-ar.md', 'saas-demo-maintenance-patch-reshoot-cost-ar.md', 'ugc-one-or-multiple-creators-budget-ar.md', 'write-natural-ugc-video-scripts.md', 'manufacturer-b2b-video-what-to-film.md', 'monthly-reels-package-cost-spain.md', 'show-price-in-video-ad-test.md', 'customer-reviews-to-video-ad-concepts.md', 'professional-spokesperson-video-cost.md', 'ugc-agency-paid-pilot-scorecard.md', 'switch-video-agencies-creative-handover.md', 'amazon-listing-vs-sponsored-brands-video.md', 'saas-trade-show-booth-demo-video.md', 'software-integration-product-demo-video.md', 'product-update-video-announcement.md', 'app-ads-custom-store-product-pages.md', 'what-to-film-service-business-video-ads.md', 'budget-multilingual-video-ads.md', 'side-by-side-product-comparison-video.md', 'video-ad-discount-gift-free-shipping.md', 'post-purchase-first-order-videos.md', 'product-videos-ecommerce-emails.md', 'software-migration-demo-video.md', 'meta-ad-library-competitor-video-analysis.md', 'linkedin-video-founder-profile-vs-company-page.md', 'b2b-explainer-motion-design-vs-live-action.md', 'saas-demo-to-three-video-ads.md', 'product-gifting-vs-paid-ugc-launch.md', 'saudi-video-ad-dialect-vs-standard-arabic.md', 'video-ad-retention-after-hook-edit-diagnosis.md', 'saas-demo-presenter-vs-voiceover.md', 'plan-month-reels-one-filming-day.md', 'skincare-ugc-brief-sunscreen-under-makeup.md', 'saudi-ramadan-eid-retail-video-ads.md', 'two-person-ugc-ad-extra-cost.md', 'saas-video-ads-free-trial-vs-demo-cta.md', 'shopify-professional-product-video-cost.md', 'uk-tiktok-shop-affiliate-vs-commissioned-video.md', 'skippable-youtube-ad-brand-timing.md', 'ugc-creator-flat-fee-vs-performance-bonus.md', 'website-demo-video-low-play-rate.md', 'support-question-video-tutorial-prioritisation.md', 'kickstarter-video-prototype-proof.md', 'first-snapchat-ad-saudi-brand-shot-list.md', 'arabic-app-demo-right-to-left-filming.md', 'saas-demo-video-before-sales-call.md', 'wholesale-collection-video-retail-buyers.md', 'sold-out-product-video-ads-reuse.md', 'b2b-video-sales-letter-vs-explainer.md', 'bilingual-brand-one-or-two-instagram-accounts.md', 'film-clothing-fit-across-sizes.md', 'software-demo-procurement-evaluation.md', 'saas-waitlist-video-product-reveal.md', 'youtube-demo-audio-tracks-vs-localised-videos.md', 'b2b-video-proof-confidential-client-work.md', 'dubai-hotel-room-video-production.md', 'adapt-meta-video-ad-for-youtube.md', 'app-win-back-video-ads.md'],
}

test('the real content folder holds no placeholder article in any language', () => {
  const dir = path.join(ROOT, 'src/content/blog')
  for (const sub of ['', 'es', 'fr', 'ar']) {
    const d = path.join(dir, sub)
    if (!fs.existsSync(d)) continue
    const mds = fs.readdirSync(d).filter((f) => f.endsWith('.md') && !f.startsWith('_'))
    // Only articles the owner has handed over for review may exist; every other language stays empty until its translation is approved.
    const allowed = APPROVED_ARTICLES[sub]
    assert.deepEqual(mds.filter((f) => !allowed.includes(f)), [], `${sub || 'en'}: no article files except the ones the owner has supplied`)
  }
})

// ── a real build of a temporary copy of the project with the fixture articles ──────────────────────────────────────────────
let tmp, dist
const read = (p) => fs.readFileSync(path.join(dist, p), 'utf8')
before(async () => {
  tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'convrt-blog-ml-')))
  for (const f of ['src', 'index.html', 'vite.config.js', 'vite-plugin-blog.js', 'vite-plugin-sitemap.js', 'vite-plugin-static-routes.js', 'vite-plugin-withheld-videos.js', 'tailwind.config.js', 'postcss.config.js', 'package.json']) fs.cpSync(path.join(ROOT, f), path.join(tmp, f), { recursive: true })
  // The build under test holds ONLY the fixture articles below, never the real ones.
  for (const sub of ['', 'es', 'fr', 'ar']) {
    const d = path.join(tmp, 'src/content/blog', sub)
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (f.endsWith('.md') && !f.startsWith('_')) fs.rmSync(path.join(d, f))
  }
  fs.mkdirSync(path.join(tmp, 'scripts'))
  fs.copyFileSync(path.join(ROOT, 'scripts/postcss-rtl-flip.js'), path.join(tmp, 'scripts/postcss-rtl-flip.js'))
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tmp, 'node_modules'), 'dir')
  for (const f of FILES) {
    const folder = f.locale === 'en' ? 'src/content/blog' : `src/content/blog/${f.locale}`
    fs.mkdirSync(path.join(tmp, folder), { recursive: true })
    fs.writeFileSync(path.join(tmp, folder, `${f.filename}.md`), f.source)
  }
  const pub = path.join(tmp, 'pub')
  fs.mkdirSync(pub)
  fs.cpSync(path.join(ROOT, 'public', 'fonts'), path.join(pub, 'fonts'), { recursive: true })
  dist = path.join(tmp, 'out')
  await build({ root: tmp, logLevel: 'silent', publicDir: pub, build: { outDir: dist, emptyOutDir: true } })
})
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }) })

test('build: localized article pages are prerendered with their own language, canonical, hreflang and BlogPosting; drafts are not built', () => {
  const es = read('es/blog/guia-de-prueba/index.html')
  assert.match(es, /<html[^>]*lang="es"/)
  assert.ok(es.includes('<link rel="canonical" href="https://www.convrt.studio/es/blog/guia-de-prueba"'))
  for (const l of ['es', 'en', 'x-default']) assert.ok(es.includes(`hreflang="${l}"`), l)
  assert.ok(!es.includes('hreflang="fr'))
  assert.ok(es.includes('Guía de prueba') && es.includes('Fixture body.'), 'the article text is in the static HTML')
  assert.ok(es.includes('"@type":"BlogPosting"') && es.includes('"inLanguage":"es"'))
  assert.ok(!/name="robots" content="noindex/.test(es))
  const en = read('blog/fixture-guide/index.html')
  assert.ok(en.includes('hreflang="es" href="https://www.convrt.studio/es/blog/guia-de-prueba"') && en.includes('hreflang="x-default"'))
  const ar = read('ar/blog/guia-de-prueba/index.html')
  assert.match(ar, /<html[^>]*dir="rtl"/)
  assert.ok(!ar.includes('hreflang="en"'), 'the Arabic article is not a translation of the English one: no relationship is invented')
  assert.ok(!fs.existsSync(path.join(dist, 'fr/blog')), 'no French article is published, so no French blog route exists')
  const assets = fs.readdirSync(path.join(dist, 'assets')).map((f) => fs.readFileSync(path.join(dist, 'assets', f), 'utf8')).join('\n')
  assert.ok(!assets.includes('Guide brouillon'), 'draft text never ships')
})

test('build: language indexes exist only for languages with a published article and stay noindex while the blog is not indexable', () => {
  assert.ok(/name="robots" content="noindex, follow"/.test(read('es/blog/index.html')))
  assert.ok(read('es/blog/index.html').includes('Guía de prueba'))
  assert.ok(/name="robots" content="noindex, follow"/.test(read('ar/blog/index.html')))
  assert.ok(!fs.existsSync(path.join(dist, 'fr/blog/index.html')))
  const xml = read('sitemap-blog.xml')
  assert.ok(xml.includes('/es/blog/guia-de-prueba') && !xml.includes('guide-brouillon') && !xml.includes('<loc>https://www.convrt.studio/es/blog</loc>'))
})
