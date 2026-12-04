/* What each built route must contain, route by route. Pure: used by the production build (vite-plugin-static-routes.js), `node scripts/validate-dist.mjs`,
   tests/rendering-integrity.test.mjs. The checks themselves live in src/lib/routes/pageIntegrity.js.

   Where each expectation comes from (no arbitrary universal thresholds):
     - the route's own head spec  → canonical, indexable or noindex
     - the locale registry        → <html lang>, <html dir>
     - a blog article's own file  → its title is the <h1>; its opening paragraph must be in <main>; its body length sets the floor
     - every other page           → a floor of HALF the text length recorded in tests/fixtures/rendering-baseline.json for that exact route (so a copy edit passes,
                                    a gutted page fails; regenerate with `node scripts/validate-dist.mjs --write-baseline` after an intentional change)  */

import { headParamsFor } from './headFor.js'
import { buildHeadSpec } from '../headSpec.js'
import { parsePath } from '../../i18n/paths.js'
import { LOCALES } from '../../i18n/locales.js'
import { BLOG_PATH } from '../../config.js'
import { isPrivatePath } from '../../seo/privateSeo.js'
import { BLOG_DEFAULT_LOCALE } from '../blog/schema.js'

/* The first sentence-like run of plain text in a Markdown body, cut before any inline syntax, so it can be searched for in the rendered <main>. */
export function openingText(body) {
  for (const raw of String(body).split('\n')) {
    const line = raw.trim()
    if (!line || /^(#|>|[-*+]\s|\d+[.)]\s|!\[|<|\||```|---)/.test(line)) continue
    const plain = line.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/[*_`\\<[]/)[0].trim()
    if (plain.length >= 30) return plain.slice(0, 60).trim()
  }
  return null
}

const plainLength = (body) => String(body).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#>*_`|\-]/g, ' ').replace(/\s+/g, ' ').trim().length

/* @param {string} p   a route path from allRoutePaths()
   @param {{publishedMetas: object[], bodies?: Map<string,string>, baseline?: Record<string,{mainText:number}>}} ctx
   bodies: `${locale}/${slug}` → Markdown body of every published article. */
export function expectationFor(p, { publishedMetas = [], bodies = new Map(), baseline = {} } = {}) {
  const { locale, basePath } = parsePath(p)
  const params = headParamsFor(p, publishedMetas)
  const spec = buildHeadSpec(params)
  const noindex = Boolean(params.robots ? /noindex/i.test(params.robots) : params.noindex)
  const expect = {
    path: p,
    locale,
    htmlLang: LOCALES[locale].htmlLang,
    dir: LOCALES[locale].dir,
    canonical: params.url ?? null,
    indexable: !noindex,
    spec,
  }
  if (isPrivatePath(p)) return { ...expect, minLinks: 0, localeCheck: false }
  if (basePath.startsWith(`${BLOG_PATH}/`)) {
    const slug = basePath.slice(BLOG_PATH.length + 1)
    const meta = publishedMetas.find((m) => (m.locale ?? BLOG_DEFAULT_LOCALE) === locale && m.slug === slug)
    const body = bodies.get(`${locale}/${slug}`)
    if (meta) expect.h1Equals = meta.title
    if (body) {
      const opening = openingText(body)
      if (opening) expect.mustContain = [opening]
      expect.minMainText = Math.floor(plainLength(body) * 0.5)
    }
    return expect
  }
  const base = baseline[p]?.mainText
  if (base) expect.minMainText = Math.floor(base * 0.5)
  return expect
}
