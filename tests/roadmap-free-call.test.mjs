// Run with: node --test tests/roadmap-free-call.test.mjs
// The Free Creative Growth Roadmap free strategy call (Dec 2026, docs/roadmap-free-call.md): server endpoint, four-language copy, no qualification, no PII in analytics.
// Every Resend / Calendly call here is a mock: nothing leaves the machine.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { processRoadmapLead, buildRoadmapAlert, normalizeRequest, verifyCalendlyBooking } from '../api/_lib/roadmapLead.js'
import { validateLead, normalizeAttribution, trafficSource, roadmapPathFor } from '../src/lib/roadmapLead.js'
import { ROADMAP_COPY } from '../src/i18n/roadmapCopy.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const LEAD = 'a1b2c3d4-e5f6-4789-abcd-0123456789ab'
const EVENT = 'https://api.calendly.com/scheduled_events/EVT12345678'
const INVITEE = `${EVENT}/invitees/INV12345678`
const fields = { name: 'Test Visitor', email: 'test@example.com', website: 'example.com' }
const body = (extra = {}) => ({ kind: 'booking_request', locale: 'en', leadId: LEAD, fields, ctaLocation: 'hero', attribution: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'spring' }, ...extra })
const ENV = { RESEND_API_KEY: 're_test_key' }

function mockFetch(status = 200, json = { id: 'x' }) {
  const calls = []
  const fn = async (url, init = {}) => { calls.push({ url, init }); return { status, json: async () => json } }
  fn.calls = calls
  return fn
}

// ── server ────────────────────────────────────────────────────────────────
test('booking request: one Resend email with the exact subject, lead id, status "Awaiting scheduling" and an idempotency key per lead', async () => {
  const f = mockFetch()
  const r = await processRoadmapLead({ body: body(), env: ENV, fetchImpl: f })
  assert.equal(r.status, 200); assert.equal(r.body.delivered, true)
  assert.equal(f.calls.length, 1)
  const { url, init } = f.calls[0]
  assert.equal(url, 'https://api.resend.com/emails')
  assert.equal(init.headers['Idempotency-Key'], `convrt-roadmap-booking_request/${LEAD}`)
  const sent = JSON.parse(init.body)
  assert.equal(sent.subject, 'New Roadmap booking request — CONVRT Studio · Test Visitor')
  assert.match(sent.text, /Awaiting scheduling/)
  assert.match(sent.text, new RegExp(`Lead id: ${LEAD}`))
  assert.match(sent.text, /INCOMPLETE booking request/)
  assert.match(sent.text, /Campaign: spring/)
  assert.deepEqual(sent.to, ['mohamed@convrt.studio'], 'only the owner is emailed (default recipient)')
  assert.equal(sent.reply_to, 'test@example.com', 'the owner can reply straight to the visitor')
})

test('inquiry: subject "New Roadmap inquiry — CONVRT Studio", message included, reply-to is the visitor', async () => {
  const f = mockFetch()
  const r = await processRoadmapLead({ body: body({ kind: 'inquiry', fields: { ...fields, message: 'We sell skincare and want new hooks.' } }), env: ENV, fetchImpl: f })
  assert.equal(r.status, 200)
  const sent = JSON.parse(f.calls[0].init.body)
  assert.equal(sent.subject, 'New Roadmap inquiry — CONVRT Studio · Test Visitor')
  assert.match(sent.text, /We sell skincare and want new hooks\./)
  assert.equal(sent.reply_to, 'test@example.com')
  assert.equal(f.calls[0].init.headers['Idempotency-Key'], `convrt-roadmap-inquiry/${LEAD}`)
})

test('validation: missing or invalid fields are refused (422) and nothing is sent; a message needs at least 10 characters', async () => {
  const f = mockFetch()
  for (const bad of [{ ...fields, name: '' }, { ...fields, email: 'not-an-email' }]) {
    const r = await processRoadmapLead({ body: body({ fields: bad }), env: ENV, fetchImpl: f })
    assert.equal(r.status, 422)
  }
  const short = await processRoadmapLead({ body: body({ kind: 'inquiry', fields: { ...fields, message: 'hi' } }), env: ENV, fetchImpl: f })
  assert.equal(short.status, 422); assert.deepEqual(short.body.fields, ['message'])
  for (const b of [body({ kind: 'apply' }), body({ locale: 'de' }), body({ leadId: 'x' }), null, []]) assert.ok([400, 422].includes((await processRoadmapLead({ body: b, env: ENV, fetchImpl: f })).status))
  assert.equal(f.calls.length, 0)
  assert.deepEqual(validateLead({ name: 'A', email: 'a@b.co' }), {}, 'website is optional')
})

test('honeypot: bots get ok without delivery, nothing is sent', async () => {
  const f = mockFetch()
  const r = await processRoadmapLead({ body: body({ hpCheck: 'spam' }), env: ENV, fetchImpl: f })
  assert.deepEqual(r.body, { ok: true, delivered: false })
  assert.equal(f.calls.length, 0)
})

test('dry run sends nothing; no Resend key answers 503; Resend 409 = already delivered; 429 = rate_limited; other failures = unavailable', async () => {
  const f = mockFetch()
  const dry = await processRoadmapLead({ body: body(), env: { ...ENV, ROADMAP_LEAD_DRY_RUN: '1' }, fetchImpl: f })
  assert.equal(dry.body.dryRun, true); assert.equal(f.calls.length, 0)
  assert.equal((await processRoadmapLead({ body: body(), env: {}, fetchImpl: f })).status, 503)
  const dup = await processRoadmapLead({ body: body(), env: ENV, fetchImpl: mockFetch(409) })
  assert.equal(dup.status, 200); assert.equal(dup.body.delivered, true)
  assert.equal((await processRoadmapLead({ body: body(), env: ENV, fetchImpl: mockFetch(429) })).body.error, 'rate_limited')
  assert.equal((await processRoadmapLead({ body: body(), env: ENV, fetchImpl: mockFetch(500) })).body.error, 'unavailable')
})

test('booking confirmed: needs matching Calendly event + invitee URIs; without a token it is labelled "not verified"; with a token Calendly is asked and the email repeats the lead id', async () => {
  const f = mockFetch()
  assert.equal((await processRoadmapLead({ body: body({ kind: 'booking_confirmed' }), env: ENV, fetchImpl: f })).status, 422, 'no URIs')
  assert.equal((await processRoadmapLead({ body: body({ kind: 'booking_confirmed', eventUri: EVENT, inviteeUri: 'https://api.calendly.com/scheduled_events/OTHER1234567/invitees/INV12345678' }), env: ENV, fetchImpl: f })).status, 422, 'invitee of another event')
  assert.equal((await processRoadmapLead({ body: body({ kind: 'booking_confirmed', eventUri: 'https://evil.example/x', inviteeUri: INVITEE }), env: ENV, fetchImpl: f })).status, 422, 'foreign URI')
  assert.equal(f.calls.length, 0)

  const unverified = await processRoadmapLead({ body: body({ kind: 'booking_confirmed', eventUri: EVENT, inviteeUri: INVITEE, leadCaptured: true }), env: ENV, fetchImpl: f })
  assert.equal(unverified.status, 200); assert.equal(unverified.body.verified, false)
  const sent = JSON.parse(f.calls[0].init.body)
  assert.equal(sent.subject, 'Roadmap booking CONFIRMED — CONVRT Studio · Test Visitor')
  assert.match(sent.text, /not verified on the server/)
  assert.match(sent.text, new RegExp(LEAD))
  assert.equal(f.calls[0].init.headers['Idempotency-Key'], `convrt-roadmap-booking_confirmed/${LEAD}`)

  // with a token: invitee and event looked up at Calendly, then one Resend email
  const calls = []
  const cal = async (url, init) => {
    calls.push({ url, init })
    if (url === INVITEE) return { status: 200, json: async () => ({ resource: { status: 'active', name: 'Test Visitor', email: 'test@example.com' } }) }
    if (url === EVENT) return { status: 200, json: async () => ({ resource: { status: 'active', name: '20-minute strategy call', start_time: '2026-12-16T12:00:00Z' } }) }
    return { status: 200, json: async () => ({}) }
  }
  const ok = await processRoadmapLead({ body: body({ kind: 'booking_confirmed', eventUri: EVENT, inviteeUri: INVITEE }), env: { ...ENV, CALENDLY_API_TOKEN: 'cal_test' }, fetchImpl: cal })
  assert.equal(ok.body.verified, true)
  assert.deepEqual(calls.filter((c) => c.url.startsWith('https://api.calendly.com')).map((c) => c.init.headers.Authorization), ['Bearer cal_test', 'Bearer cal_test'])
  assert.equal(calls.filter((c) => c.url === 'https://api.resend.com/emails').length, 1)
  assert.deepEqual(await verifyCalendlyBooking({ eventUri: EVENT, inviteeUri: INVITEE }, { env: {}, fetchImpl: cal }), { verified: false, reason: 'not_configured' })
})

test('attribution: only utm_* strings, a site path, a bare referrer host and an ad-network name survive; never a click id', () => {
  const a = normalizeAttribution({ utm_source: 'google', gclid: 'G1', landing_page: 'https://evil.example/x', referrer: 'https://a.b/c', ads_click: 'google', extra: 'x' })
  assert.deepEqual(a, { utm_source: 'google', ads_click: 'google' })
  assert.match(trafficSource({ ads_click: 'google' }), /Google Ads/)
  assert.match(trafficSource({}), /direct|none/i)
  const req = normalizeRequest(body({ ctaLocation: 'nav' }))
  assert.match(buildRoadmapAlert(req, { now: new Date('2026-12-12T10:00:00Z') }).rows.find(([k]) => k === 'Button used')[1], /Menu bar/)
  assert.equal(normalizeRequest(body({ ctaLocation: '<script>' })).ctaLocation, 'hero')
  assert.deepEqual(['en', 'es', 'fr', 'ar'].map(roadmapPathFor), ['/creative-growth-roadmap', '/es/creative-growth-roadmap', '/fr/creative-growth-roadmap', '/ar/creative-growth-roadmap'])
})

test('endpoint: POST only, same-origin only, 16 KB body limit', () => {
  const s = read('api/roadmap-lead.js')
  assert.match(s, /req\.method !== 'POST'/); assert.match(s, /isSameOrigin\(/); assert.match(s, /MAX_BODY_BYTES = 16 \* 1024/)
  assert.ok(!/console\.(log|error)\([^)]*(email|name|message)/.test(read('api/_lib/roadmapLead.js')), 'no personal data in logs')
  assert.match(read('vite.config.js'), /'roadmap-lead'/, 'served by the dev middleware too')
})

// ── copy ──────────────────────────────────────────────────────────────────
const shape = (o) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(shape) : shape(v)])) : typeof o)

test('copy: es, fr and ar have exactly the English structure, with no empty string', () => {
  const en = shape(ROADMAP_COPY.en)
  for (const l of ['es', 'fr', 'ar']) {
    assert.deepEqual(shape(ROADMAP_COPY[l]), en, `${l}: same keys as English`)
    const walk = (o, p) => { if (typeof o === 'string') assert.ok(o.trim(), `${l}.${p} is empty`); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, `${p}.${k}`) }
    walk(ROADMAP_COPY[l], l)
  }
})

test('copy: the owner\'s headline and CTAs in all four languages, brand always "CONVRT Studio", no qualification wording', () => {
  const want = {
    en: ['Get 5 free ad ideas for your brand.', 'Book my free strategy call', 'Send us a message'],
    es: ['Consigue 5 ideas gratis para los anuncios de tu marca.', 'Reserva tu sesión estratégica gratis', 'Envíanos un mensaje'],
    fr: ['Recevez 5 idées de publicités gratuites pour votre marque.', 'Réservez votre appel stratégique gratuit', 'Envoyez-nous un message'],
    ar: ['احصل على 5 أفكار إعلانية مجانًا لعلامتك التجارية', 'احجز جلستك الاستراتيجية مجانًا', 'راسلنا'],
  }
  for (const [l, [h, p, s]] of Object.entries(want)) {
    const c = ROADMAP_COPY[l].hero
    assert.equal(c.headline.replace(/ /g, ' '), h, `${l} headline`)
    assert.equal(c.primary, p, `${l} primary CTA`)
    assert.equal(c.secondary, s, `${l} secondary CTA`)
  }
  assert.equal(ROADMAP_COPY.en.hero.eyebrow, 'Free Creative Growth Roadmap')
  assert.equal(ROADMAP_COPY.en.hero.supporting, 'Discover five creative concepts tailored to your product, audience and advertising goals in a free strategy call with our team.')
  assert.equal(ROADMAP_COPY.en.hero.reassurance, '100% free. No obligation to purchase.')
  assert.equal(ROADMAP_COPY.en.booking.submit, 'Continue to calendar')
  assert.equal(ROADMAP_COPY.en.message.submit, 'Send my message')
  for (const l of ['en', 'es', 'fr', 'ar']) {
    const all = JSON.stringify(ROADMAP_COPY[l])
    assert.ok(!/CONVRT(?! Studio)/.test(all), `${l}: brand written as CONVRT Studio`)
    assert.ok(!/qualif|eligib|good fit|cualific|élig|ملاءمة|مؤهل/i.test(all), `${l}: no qualification wording`)
    assert.equal(ROADMAP_COPY[l].faq.length ?? ROADMAP_COPY[l].faq.items.length, 5, `${l}: five FAQ questions`)
  }
})

// ── analytics ─────────────────────────────────────────────────────────────
test('analytics: no Roadmap event ever carries a name, email, website or message; tracking cannot break the forms', () => {
  const files = ['src/components/roadmap/RoadmapStart.jsx', 'src/components/roadmap/RoadmapCalendar.jsx', 'src/components/roadmap/RoadmapCtas.jsx', 'src/components/roadmap/EmailLine.jsx', 'src/components/roadmap/RoadmapSections.jsx', 'src/RoadmapPage.jsx', 'src/components/Nav.jsx']
  for (const f of files) {
    const s = read(f)
    for (const m of s.matchAll(/(?:roadmapTrack(?:Once)?|trackEvent)\(([^)]*)\)/g)) {
      assert.ok(!/values\.|fields|\.email|\.name\b|\.website|\.message|invitee|eventUri/.test(m[1]), `${f}: event arguments carry no personal data: ${m[1]}`)
    }
  }
  const t = read('src/lib/roadmapTracking.js')
  assert.match(t, /try \{/, 'tracking is wrapped so a failure never blocks a lead')
  assert.ok(!/email|website|message|values|fields/i.test(t.replace(/\/\*[\s\S]*?\*\//g, '')), 'the helper adds only locale and traffic parameters')
})
