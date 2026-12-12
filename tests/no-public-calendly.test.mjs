// Run with: npm run build && node --test tests/no-public-calendly.test.mjs
// Owner decision, 27 Nov 2026: no unrestricted PUBLIC Calendly link on the website in any language. The calendar stays inside the Creative Growth Roadmap's booking
// flow (shown only after the visitor sends their details, so it is not in the static HTML), and private invitations. The paid-traffic landing page /scale opens the Roadmap too.
// Dec 2026 (docs/roadmap-free-call.md): the Roadmap's free strategy call embeds Calendly inline, but only after the visitor sends name and email; no served page
// loads anything from Calendly and the embed code exists only in the Roadmap page chunk (see the second test and tests/booking-gate.test.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ORGANIC_CTA } from '../src/seo/businessKnowledge.js'
import { resolveCta, primaryAction } from '../src/i18n/cta.js'
import { OFFER_PATHS } from '../src/config.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist')
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
const ALLOWED = [] // /scale no longer links Calendly either (owner decision, 27 Nov 2026: Scale pages included)

test('built HTML: no page in any language links to calendly.com (the /scale paid landing page opens the Roadmap)', { skip: !fs.existsSync(DIST) && 'dist/ not built' }, () => {
  const pages = walk(DIST).filter((f) => f.endsWith('.html'))
  assert.ok(pages.length > 60)
  const offenders = pages.map((f) => path.relative(DIST, f)).filter((rel) => !ALLOWED.some((re) => re.test(rel)) && /href="[^"]*calendly\.com/i.test(fs.readFileSync(path.join(DIST, rel), 'utf8')))
  assert.deepEqual(offenders, [])
})

test('nothing from Calendly is loaded by any page: no iframe, script, link or preconnect in the built HTML; the embed code lives only in the Roadmap chunk', { skip: !fs.existsSync(DIST) && 'dist/ not built' }, () => {
  const files = walk(DIST).filter((f) => /\.(html|js|css)$/.test(f))
  assert.ok(files.length > 60)
  const embedChunks = []
  for (const f of files) {
    const t = fs.readFileSync(f, 'utf8')
    const rel = path.relative(DIST, f)
    assert.ok(!/assets\.calendly\.com/.test(t), `${rel}: no Calendly widget script`)
    if (rel.endsWith('.html')) {
      assert.ok(!/<(iframe|script|link)[^>]+calendly/i.test(t), `${rel}: no Calendly iframe, script or link tag in the served HTML`)
      assert.ok(!/embed_type=|embed_domain/.test(t), `${rel}: no embed parameter in the served HTML`)
    } else if (/embed_type|embed_domain|calendly\.event_scheduled/.test(t)) embedChunks.push(rel)
  }
  // Dec 2026 (docs/roadmap-free-call.md): the inline calendar is code in the lazily loaded Roadmap page chunk, mounted only after "Continue to calendar".
  assert.equal(embedChunks.length, 1, `exactly one chunk carries the embed: ${embedChunks.join(', ')}`)
  assert.match(embedChunks[0], /^assets\/RoadmapPage-[\w-]+\.js$/)
})

test('the organic route is the Contact inquiry with the service chosen; no CTA helper falls back to Calendly', () => {
  assert.equal(ORGANIC_CTA.href, '/contact?service=organic')
  assert.equal(ORGANIC_CTA.external, false)
  for (const locale of ['es', 'fr', 'ar']) {
    assert.ok(!/calendly/.test(JSON.stringify(resolveCta(locale, { href: OFFER_PATHS.roadmap }))), `resolveCta ${locale}`)
    assert.ok(!/calendly/.test(JSON.stringify(primaryAction(locale))), `primaryAction ${locale}`)
  }
})

test('the Contact form preselects only a known service from ?service=', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/contact/ContactForm.jsx'), 'utf8')
  assert.match(src, /new URLSearchParams\(window\.location\.search\)\.get\('service'\)/)
  assert.match(src, /SERVICE_KEYS\.includes\(wanted\)/)
})
