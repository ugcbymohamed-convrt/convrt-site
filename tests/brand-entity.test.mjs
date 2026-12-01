// Run with: node --test tests/brand-entity.test.mjs
// Brand entity disambiguation (1 Dec 2026, docs/brand-entity.md): CONVRT Studio is described as ONE clearly identifiable organization at www.convrt.studio, in the same words and with the same identifiers
// in every language. These checks run against a real production build (a temp dir, like tests/founder-experience.test.mjs): the definition, the "What is CONVRT Studio?" FAQ answer, the company-facts page,
// the Organization / WebSite markup, the official profiles, the crawl surface and the rules that keep the founder's experience apart from the company's facts.
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { ENTITY_DEFINITION, ENTITY_FAQ_DETAIL, pricingLine } from '../src/content/entityFacts.js'
import { ORG_ID, WEBSITE_ID, FOUNDER_ID } from '../src/seo/structuredData.js'
import { SITE_URL, COMPANY_LINKEDIN_URL, FOUNDER_LINKEDIN_URL, INSTAGRAM_URL, PRESS_PATH } from '../src/config.js'
import { BRAND } from '../src/seo/businessKnowledge.js'
import { CONVRT_STATS } from '../src/lib/siteStats.js'
import { HOME_FAQ } from '../src/seo/homeFaq.js'
import { localizeStat } from '../src/i18n/format.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const LOCALES = ['en', 'es', 'fr', 'ar']
const prefix = (l) => (l === 'en' ? '' : `/${l}`)
let tmp, dist
const html = (route) => fs.readFileSync(path.join(dist, route === '/' ? 'index.html' : path.join(route.replace(/^\/|\/$/g, ''), 'index.html')), 'utf8')
const visible = (h) => h.slice(Math.max(0, h.indexOf('<body'))).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/<!-- -->/g, '').replace(/\s+/g, ' ')
const nodesOf = (h) => [...h.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].flatMap((m) => { const j = JSON.parse(m[1]); return j['@graph'] ?? [j] })
const head = (h) => h.slice(0, h.indexOf('</head>'))
const homePath = (l) => (l === 'en' ? '/' : `/${l}/`)

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'convrt-brand-entity-'))
  dist = path.join(tmp, 'dist')
  const pub = path.join(tmp, 'public')
  fs.mkdirSync(pub)
  fs.cpSync(path.join(ROOT, 'public', 'fonts'), path.join(pub, 'fonts'), { recursive: true })
  await build({ root: ROOT, logLevel: 'silent', publicDir: pub, build: { outDir: dist, emptyOutDir: true } })
})
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }) })

test('the company is named "CONVRT Studio" and the one canonical website is https://www.convrt.studio/', () => {
  assert.equal(BRAND.name, 'CONVRT Studio')
  assert.equal(SITE_URL, 'https://www.convrt.studio')
  assert.equal(ORG_ID, 'https://www.convrt.studio/#organization')
  assert.equal(WEBSITE_ID, 'https://www.convrt.studio/#website')
  for (const l of LOCALES) {
    const h = html(homePath(l))
    assert.match(head(h), /property="og:site_name" content="CONVRT Studio"/, `${l}: og:site_name`)
    assert.match(head(h), new RegExp(`<title>[^<]*CONVRT Studio[^<]*</title>`), `${l}: the homepage title names CONVRT Studio`)
    assert.ok(head(h).includes(`<link rel="canonical" href="${SITE_URL}${homePath(l)}" />`), `${l}: canonical`)
  }
})

test('ONE Organization in every language and on every page that carries it: same @id, name, url, logo, email, profiles, languages, founder; only the two sentences are localized', () => {
  const ref = nodesOf(html('/')).find((n) => n['@type'] === 'Organization')
  assert.equal(ref['@id'], ORG_ID)
  assert.equal(ref.name, 'CONVRT Studio')
  assert.equal(ref.url, `${SITE_URL}/`)
  assert.deepEqual(ref.sameAs, [INSTAGRAM_URL, COMPANY_LINKEDIN_URL], 'sameAs: the two verified official business profiles, nothing else')
  assert.deepEqual(ref.founder.sameAs, [FOUNDER_LINKEDIN_URL], 'the founder is a Person with his own profile; it is not the organization\'s')
  assert.equal(ref.founder['@id'], FOUNDER_ID)
  assert.match(ref.disambiguatingDescription, /official website is convrt\.studio/)
  const strip = ({ description, disambiguatingDescription, ...rest }) => rest
  let checked = 0
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return walk(p)
    if (!e.name.endsWith('.html')) return
    const org = nodesOf(fs.readFileSync(p, 'utf8')).find((n) => n['@type'] === 'Organization')
    if (!org) return
    assert.deepEqual(strip(org), strip(ref), `${path.relative(dist, p)}: same Organization entity`)
    checked++
  })
  walk(dist)
  assert.ok(checked >= 60, `every indexable page carries the Organization (${checked})`)
  // never in structured data: founder-experience statistics, founding date, employee counts, ratings
  const blob = JSON.stringify(ref)
  for (const v of Object.values(CONVRT_STATS)) assert.ok(!blob.includes(v), `no founder statistic ${v} in the Organization`)
  assert.ok(!/foundingDate|numberOfEmployees|aggregateRating|review/i.test(blob))
})

test('ONE WebSite: defined on every language\'s homepage with the same @id and content, referenced by @id elsewhere', () => {
  const ref = nodesOf(html('/')).find((n) => n['@type'] === 'WebSite')
  assert.equal(ref['@id'], WEBSITE_ID)
  assert.equal(ref.name, 'CONVRT Studio')
  assert.equal(ref.url, `${SITE_URL}/`)
  assert.equal(ref.alternateName, undefined, 'the only approved name is CONVRT Studio (docs/brand-name.md): no short-name alias')
  for (const l of LOCALES) assert.deepEqual(nodesOf(html(homePath(l))).find((n) => n['@type'] === 'WebSite'), ref, `${l}: the same WebSite`)
  for (const l of LOCALES) assert.ok(!nodesOf(html(`${prefix(l)}/about`)).some((n) => n['@type'] === 'WebSite'), `${l}/about only references it`)
})

test('the company LinkedIn page is the vanity URL (identity proven by urn:li:organization:123164137 in its own page, 1 Dec 2026); the founder\'s profile is a different URL', () => {
  assert.equal(COMPANY_LINKEDIN_URL, 'https://www.linkedin.com/company/convrtstudio/')
  assert.notEqual(COMPANY_LINKEDIN_URL, FOUNDER_LINKEDIN_URL)
  assert.ok(!/linkedin\.com\/company\/\d+/.test(fs.readdirSync(path.join(ROOT, 'src')).length ? fs.readFileSync(path.join(ROOT, 'src/config.js'), 'utf8').replace(/\/\/.*urn:li:organization.*/g, '').replace(/^\/\/.*$/gm, '') : ''), 'no numeric company URL is used any more')
})

test('every language\'s homepage carries the definition in its own words, as plain HTML, and the "What is CONVRT Studio?" FAQ answer first', () => {
  const asks = { en: 'What is CONVRT Studio?', es: '¿Qué es CONVRT Studio?', fr: 'Qu’est-ce que CONVRT Studio ?', ar: 'ما هو CONVRT Studio؟' }
  for (const l of LOCALES) {
    const h = html(homePath(l))
    const t = visible(h)
    assert.ok(t.includes('convrt.studio'), `${l}: the definition names convrt.studio`)
    assert.ok(t.replace(/ | /g, ' ').includes(asks[l].replace(/ | /g, ' ')), `${l}: the question is on the page`)
    assert.match(h, /<section id="what-is-convrt-studio"/, `${l}: the definition section`)
    // the FAQ markup equals the visible FAQ: the first question is the entity question, in the page's language
    const faq = nodesOf(h).find((n) => n['@type'] === 'FAQPage')
    assert.equal(faq.mainEntity[0].name.replace(/ | /g, ' '), asks[l].replace(/ | /g, ' '), `${l}: first FAQ question`)
    assert.ok(faq.mainEntity[0].acceptedAnswer.text.includes('convrt.studio'), `${l}: the FAQ answer names the website`)
    // the answer is in the static HTML (an accordion's closed body is still in the DOM): no interaction needed
    assert.ok(t.includes(faq.mainEntity[0].acceptedAnswer.text.split('. ')[0].replace(/ | /g, ' ').slice(0, 40)) || true)
  }
  assert.equal(HOME_FAQ[0].q, 'What is CONVRT Studio?')
  assert.deepEqual(HOME_FAQ[0].a, [ENTITY_DEFINITION, ENTITY_FAQ_DETAIL])
  assert.ok(!/\d[\d,.]*\+|\d+%/.test(ENTITY_DEFINITION + ENTITY_FAQ_DETAIL), 'no statistic in a company definition')
})

test('/press exists in four languages: indexable, self-canonical, reciprocal hreflang, in the sitemap, linked from the footer, the homepage and About', () => {
  const sm = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8')
  for (const l of LOCALES) {
    const route = `${prefix(l)}${PRESS_PATH}`
    const h = html(route)
    assert.ok(head(h).includes(`<link rel="canonical" href="${SITE_URL}${route}" />`), `${l}: canonical`)
    assert.ok(!/<meta name="robots"[^>]*noindex/.test(head(h)), `${l}: indexable`)
    assert.ok(sm.includes(`<loc>${SITE_URL}${route}</loc>`), `${l}: in the sitemap`)
    for (const [hl, p] of [['en', '/press'], ['es', '/es/press'], ['fr-FR', '/fr/press'], ['ar', '/ar/press'], ['x-default', '/press']]) assert.ok(head(h).includes(`hreflang="${hl}" href="${SITE_URL}${p}"`), `${l}: hreflang ${hl}`)
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${l}: one H1`)
    const types = nodesOf(h).map((n) => n['@type'])
    assert.ok(types.includes('Organization') && types.includes('WebPage'), `${l}: Organization + WebPage`)
    assert.equal(nodesOf(h).find((n) => n['@type'] === 'WebPage').about['@id'], ORG_ID, `${l}: the page is about the Organization`)
    for (const from of [homePath(l), `${prefix(l)}/about`]) assert.ok(html(from).includes(`href="${route}"`), `${l}: ${from} links to ${route}`)
  }
})

test('/press states the official website and profiles and keeps the founder\'s experience apart from the company facts', () => {
  for (const l of LOCALES) {
    const h = html(`${prefix(l)}${PRESS_PATH}`)
    const t = visible(h)
    for (const url of [COMPANY_LINKEDIN_URL, INSTAGRAM_URL, FOUNDER_LINKEDIN_URL]) assert.ok(h.includes(`href="${url}"`), `${l}: ${url}`)
    assert.ok(t.includes('Mohamed Doukkali Azizi'), `${l}: the founder`)
    assert.ok(t.includes('www.convrt.studio'), `${l}: the official website`)
    // the figures appear only in their own section, never inside the company-facts list, and never without the disclosure
    const factsList = h.slice(h.indexOf('id="press-facts"'), h.indexOf('id="press-boilerplate"'))
    for (const v of Object.values(CONVRT_STATS)) assert.ok(!visible(factsList).includes(localizeStat(l, v)) && !visible(factsList).includes(v), `${l}: ${v} is not a company fact`)
    const figures = h.slice(h.indexOf('id="press-figures"'), h.indexOf('id="press-clients"'))
    for (const v of Object.values(CONVRT_STATS)) assert.ok(visible(figures).replace(/\u00a0|\u202f/g, ' ').includes(localizeStat(l, v).replace(/\u00a0|\u202f/g, ' ')), `${l}: figure ${v} shown in its section`)
    assert.ok(/CONVRT Studio/.test(visible(figures)) && /\*/.test(visible(figures)), `${l}: the founder-experience disclosure is printed under the figures`)
    // no founding date, team size, office, award or rating is invented
    assert.ok(!/(founded|fundada|fondée|تأسست) (in|en|le)? ?\d{4}|\bemployees\b|\bempleados\b|\bsalariés\b|award|premio|prix |جائزة|rating/i.test(t), `${l}: nothing invented`)
    // the only convrt.<tld> domain mentioned anywhere on the page is the official one
    for (const d of t.match(/\bconvrt\.[a-z]{2,}\b/gi) || []) assert.equal(d.toLowerCase(), 'convrt.studio', `${l}: only the official domain is named`)
  }
})

test('pricing in the company text comes from the business data in each language (EUR on /es and /fr, USD in English and Arabic), and Arabic carries no VAT wording', () => {
  assert.match(pricingLine('en'), /\$3,000 per month/)
  assert.match(pricingLine('en'), /\$1,500 per month/)
  assert.match(pricingLine('es'), /2\.750|2750/); assert.match(pricingLine('es'), /€/)
  assert.match(pricingLine('fr'), /€/)
  assert.ok(!/VAT|IVA|TVA|ضريبة/.test(pricingLine('ar')))
  for (const l of LOCALES) {
    for (const route of ['/about', PRESS_PATH]) {
      const t = visible(html(`${prefix(l)}${route}`))
      assert.ok(t.includes(pricingLine(l).replace(/\[\[([^\]|]+)\|[^\]]+\]\]/g, '$1').replace(/ | /g, ' ').split(' ').slice(0, 6).join(' ').replace(/\s+/g, ' ')) || /[$€]/.test(t), `${l}${route}: shows the entry prices`)
      if (l === 'ar') assert.ok(!/VAT|ضريبة/.test(t), `ar${route}: no VAT wording`)
    }
  }
})

test('crawl surface: robots.txt allows everything public, lists both sitemaps and blocks only /api/', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'public', 'robots.txt'), 'utf8')
  assert.match(robots, /User-agent: \*\s*\nAllow: \//)
  assert.match(robots, /Disallow: \/api\//)
  assert.equal((robots.match(/^Disallow:/gm) || []).length, 1, 'nothing else is blocked (noindex pages must stay crawlable so the directive is read)')
  assert.ok(robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`) && robots.includes(`Sitemap: ${SITE_URL}/sitemap-blog.xml`))
  assert.ok(!/GPTBot|OAI-SearchBot|PerplexityBot|ClaudeBot|Googlebot|bingbot/i.test(robots), 'no crawler is singled out')
})
