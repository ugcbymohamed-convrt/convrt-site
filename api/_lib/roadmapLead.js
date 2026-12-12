/* ─────────────────────────────────────────────
   POST /api/roadmap-lead → owner notification for the Free Creative Growth Roadmap (server only). Rules: src/lib/roadmapLead.js, docs/roadmap-free-call.md.

   • ONE owner email per request, through Resend (the same sender, recipient and HTML layout as every other form: buildAlert in ./notify.js). Reply-To is the visitor.
   • The owner's inbox is the system of record (no database, as for the Contact form and the project application). Each email carries the LEAD ID; a booking confirmation
     repeats the lead id of its request, so: request without a confirmation = incomplete booking request.
   • Duplicates: the Resend Idempotency-Key is `convrt-roadmap-<kind>/<lead id>` (24 h): a retried or doubled request for the same lead never sends a second email, and a 409 from
     Resend for that key counts as already delivered.
   • booking_confirmed is VERIFIED against Calendly's API when CALENDLY_API_TOKEN is set (personal access token of the account that owns the event): the invitee must exist
     and be active; the email then shows Calendly's own name, email and start time. Without the token it is clearly labelled "reported by the calendar, not verified".
   • Honeypot (`hpCheck`): bots get { ok: true, delivered: false } and nothing is sent; the page never shows success or fires a conversion for that answer.
   • ROADMAP_LEAD_DRY_RUN=1 (local testing): everything is validated and the email is built, nothing is sent; the answer says dryRun. Never set it on Production.
   • Never log names, emails, messages or Calendly identifiers.
───────────────────────────────────────────── */

import { RESEND_ENDPOINT, buildAlert } from './notify.js'
import {
  CALENDLY_EVENT_URI_RE,
  CALENDLY_INVITEE_URI_RE,
  LEAD_ID_RE,
  LEAD_KINDS,
  LEAD_LOCALES,
  normalizeAttribution,
  normalizeLead,
  roadmapPathFor,
  trafficSource,
  validateLead,
} from '../../src/lib/roadmapLead.js'

const json = (status, body) => ({ status, body })
const TIMEOUT_MS = 6000
const LOCALE_NAME = { en: 'English', es: 'Spanish', fr: 'French', ar: 'Arabic' }
const CTA_LABEL = { hero: 'Top of the page (hero)', footer: 'Bottom of the page', nav: 'Menu bar button' }

function logKind(kind, detail) {
  // eslint-disable-next-line no-console
  console.error(`[roadmap-lead] ${kind}`, detail ?? '')
}

const madridTime = (d) => {
  try {
    return `${new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Europe/Madrid' }).format(d)} (Madrid) · ${d.toISOString()}`
  } catch {
    return d.toISOString()
  }
}

function attributionRows(attr) {
  return [
    ['Traffic source', trafficSource(attr)],
    ['Campaign', attr.utm_campaign || '(none)'],
    ['Other campaign details', ['utm_content', 'utm_term'].filter((k) => attr[k]).map((k) => `${k}=${attr[k]}`).join(' · ') || '(none)'],
    ['Original landing page', attr.landing_page || '(not recorded: shared only when analytics cookies are accepted)'],
  ]
}

/* Calendly's own record of the booking. Returns { verified: true, name, email, start, eventName, canceled } or { verified: false, reason }. */
export async function verifyCalendlyBooking({ eventUri, inviteeUri }, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const token = String(env.CALENDLY_API_TOKEN || '').trim()
  if (!token) return { verified: false, reason: 'not_configured' }
  if (!CALENDLY_INVITEE_URI_RE.test(inviteeUri) || !CALENDLY_EVENT_URI_RE.test(eventUri) || !inviteeUri.startsWith(`${eventUri}/invitees/`)) return { verified: false, reason: 'bad_uri' }
  const get = async (url) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
      const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: controller.signal })
      if (res.status < 200 || res.status >= 300) return { error: res.status }
      return { resource: (await res.json())?.resource }
    } catch (err) {
      return { error: err?.name || 'error' }
    } finally {
      clearTimeout(timer)
    }
  }
  const [inv, ev] = await Promise.all([get(inviteeUri), get(eventUri)])
  if (!inv.resource || !ev.resource) {
    logKind('calendly_verify_failed', { invitee: inv.error ?? null, event: ev.error ?? null })
    return { verified: false, reason: 'lookup_failed' }
  }
  return {
    verified: true,
    canceled: inv.resource.status !== 'active' || ev.resource.status === 'canceled',
    name: String(inv.resource.name || ''),
    email: String(inv.resource.email || ''),
    start: String(ev.resource.start_time || ''),
    eventName: String(ev.resource.name || ''),
  }
}

/* The body the browser may send. */
export function normalizeRequest(body) {
  const b = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
  return {
    kind: LEAD_KINDS.includes(b.kind) ? b.kind : null,
    locale: LEAD_LOCALES.includes(b.locale) ? b.locale : null,
    leadId: typeof b.leadId === 'string' && LEAD_ID_RE.test(b.leadId) ? b.leadId : '',
    ctaLocation: CTA_LABEL[b.ctaLocation] ? b.ctaLocation : 'hero',
    leadCaptured: b.leadCaptured === true,
    eventUri: typeof b.eventUri === 'string' && CALENDLY_EVENT_URI_RE.test(b.eventUri) ? b.eventUri : '',
    inviteeUri: typeof b.inviteeUri === 'string' && CALENDLY_INVITEE_URI_RE.test(b.inviteeUri) ? b.inviteeUri : '',
    fields: normalizeLead(b.fields),
    rawFields: b.fields,
    attribution: normalizeAttribution(b.attribution),
  }
}

export function buildRoadmapAlert(req, { now, calendly } = {}) {
  const f = req.fields
  const at = madridTime(now)
  const common = [
    ['Name', f.name],
    ['Email', f.email],
    ['Brand website or social profile', f.website || '(not given)'],
    ['Language', `${LOCALE_NAME[req.locale]} (${req.locale})`],
    ['Page', roadmapPathFor(req.locale)],
    ['Button used', CTA_LABEL[req.ctaLocation]],
    ...attributionRows(req.attribution),
    ['Submitted', at],
    ['Lead id', req.leadId],
  ]

  if (req.kind === 'inquiry') {
    return {
      subject: `New Roadmap inquiry — CONVRT Studio · ${f.name}`,
      title: 'New message from the Free Creative Growth Roadmap page ("Send us a message"). No call was booked: reply to this email to answer.',
      rows: [['Type', 'DIRECT INQUIRY (message)'], ['Conversion path', 'Send us a message'], ...common.slice(0, 3), ['Message', f.message], ...common.slice(3)],
      footer: 'Reply to this email to reach the sender. Nothing was sent to the sender automatically and they were not added to any mailing list.',
      replyTo: f.email,
    }
  }

  if (req.kind === 'booking_request') {
    return {
      subject: `New Roadmap booking request — CONVRT Studio · ${f.name}`,
      title: 'Someone asked for the free Creative Growth Roadmap strategy call and was shown the calendar. This is NOT a booking yet.',
      rows: [
        ['Type', 'BOOKING REQUEST'],
        ['Booking status', 'Awaiting scheduling: the visitor is choosing a time in Calendly. If no "Roadmap booking CONFIRMED" email with the same lead id follows, it is an INCOMPLETE booking request.'],
        ['Conversion path', 'Book my free strategy call'],
        ...common,
      ],
      footer: 'Reply to this email to reach the visitor. Nothing was sent to them automatically and they were not added to any mailing list.',
      replyTo: f.email,
    }
  }

  // booking_confirmed
  const c = calendly || { verified: false, reason: 'not_configured' }
  const verification = c.verified
    ? c.canceled ? 'Verified with the Calendly API, but Calendly reports the booking as CANCELED.' : 'Verified with the Calendly API (the booking exists and is active).'
    : c.reason === 'not_configured'
      ? 'Reported by the embedded Calendly calendar on the page (not verified on the server: CALENDLY_API_TOKEN is not set). Check Calendly for the booking.'
      : 'Reported by the embedded Calendly calendar on the page. The server could not confirm it with Calendly; check Calendly for the booking.'
  const rows = [
    ['Type', 'CONFIRMED BOOKING'],
    ['Booking status', c.verified && c.canceled ? 'Canceled in Calendly' : 'Scheduled in Calendly'],
    ['Verification', verification],
    ['Matching booking request', req.leadCaptured ? `Yes: same lead id as the "New Roadmap booking request" email (${req.leadId}).` : 'No request email was delivered for this lead (the details step failed on the page); the visitor\'s details are below.'],
    ...common,
  ]
  if (c.verified) {
    rows.splice(4, 0,
      ['Name in Calendly', c.name || '(not given)'],
      ['Email in Calendly', c.email || '(not given)'],
      ['Meeting start (UTC)', c.start || '(unknown)'],
      ['Calendly event', c.eventName || '(unknown)'])
  }
  return {
    subject: `Roadmap booking CONFIRMED — CONVRT Studio · ${f.name || c.name || 'visitor'}`,
    title: 'A visitor booked the free Creative Growth Roadmap strategy call in the calendar on the page.',
    rows,
    footer: 'Calendly sends its own confirmation and calendar invitation. Nothing else was sent automatically.',
    replyTo: f.email || c.email || undefined,
  }
}

async function deliver(alert, key, idempotencyKey, { env, fetchImpl }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const res = await fetchImpl(RESEND_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(buildAlert(alert, env)),
      signal: controller.signal,
    })
    if (res.status >= 200 && res.status < 300) return { ok: true }
    // 409 for this key: the same lead was already delivered (or is being delivered) within 24 h. Not a failure, and never a second email.
    if (res.status === 409) {
      logKind('duplicate_suppressed')
      return { ok: true, duplicate: true }
    }
    logKind('resend_refused', { status: res.status })
    return { ok: false, status: res.status }
  } catch (err) {
    logKind('resend_error', { name: err?.name })
    return { ok: false }
  } finally {
    clearTimeout(timer)
  }
}

export async function processRoadmapLead({ body, env = process.env, fetchImpl = globalThis.fetch, now = () => new Date() }) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json(400, { ok: false, error: 'invalid_request' })

  if (typeof body.hpCheck === 'string' && body.hpCheck.trim() !== '') {
    logKind('honeypot_hit')
    return json(200, { ok: true, delivered: false })
  }

  const req = normalizeRequest(body)
  if (!req.kind || !req.locale || !req.leadId) return json(422, { ok: false, error: 'invalid_request', fields: ['request'] })

  let calendly
  if (req.kind === 'booking_confirmed') {
    if (!req.eventUri || !req.inviteeUri || !req.inviteeUri.startsWith(`${req.eventUri}/invitees/`)) return json(422, { ok: false, error: 'invalid_request', fields: ['booking'] })
    // The visitor's own details accompany the confirmation so the email is readable on its own; they were validated when the request was made.
    const errors = validateLead(req.rawFields)
    if (Object.keys(errors).length) return json(422, { ok: false, error: 'invalid_lead', fields: Object.keys(errors) })
    calendly = await verifyCalendlyBooking(req, { env, fetchImpl })
  } else {
    const errors = validateLead(req.rawFields, { withMessage: req.kind === 'inquiry' })
    if (Object.keys(errors).length) return json(422, { ok: false, error: 'invalid_lead', fields: Object.keys(errors) })
  }

  const alert = buildRoadmapAlert(req, { now: now(), calendly })
  if (String(env.ROADMAP_LEAD_DRY_RUN || '') === '1') return { ...json(200, { ok: true, delivered: false, dryRun: true }), alert }

  const key = String(env.RESEND_API_KEY || '').trim()
  if (!key) {
    logKind('not_configured')
    return json(503, { ok: false, error: 'unavailable' })
  }
  const sent = await deliver(alert, key, `convrt-roadmap-${req.kind}/${req.leadId}`, { env, fetchImpl })
  if (!sent.ok) return json(502, { ok: false, error: sent.status === 429 ? 'rate_limited' : 'unavailable' })
  return json(200, { ok: true, delivered: true, ...(calendly ? { verified: calendly.verified === true && !calendly.canceled } : {}) })
}
