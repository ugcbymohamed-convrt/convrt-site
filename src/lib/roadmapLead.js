/* ─────────────────────────────────────────────
   FREE CREATIVE GROWTH ROADMAP: the two conversion paths (Dec 2026, docs/roadmap-free-call.md).

   Shared by the browser (src/components/roadmap/*) and the serverless endpoint (api/_lib/roadmapLead.js), so both sides accept exactly the same values.
   There is NO qualification any more: every brand can book the free strategy call or send a message, whatever its budget, size or revenue.

   Three kinds of request reach POST /api/roadmap-lead, each one owner email (Resend), each with its own subject so the inbox tells them apart:
     • 'booking_request'   Option A, step 1: name, email, optional website, sent when the visitor presses "Continue to calendar". Recorded as
                           "BOOKING REQUEST, awaiting scheduling". The calendar appears right after (or even when this fails: see the component).
     • 'booking_confirmed' Option A, step 2: Calendly reported a scheduled event inside the embedded calendar. Carries the same lead id, so the owner can
                           match it to the request. Verified against Calendly's API when CALENDLY_API_TOKEN is set; otherwise labelled "not verified".
     • 'inquiry'           Option B: name, email, optional website, message.
   A request with no matching confirmation is an INCOMPLETE booking request. Never treat a request as a meeting.

   Nothing partially typed is ever sent: the browser posts only on an explicit submit. Nothing goes to MailerLite or a marketing list.
───────────────────────────────────────────── */

import { EMAIL_RE, normalizeWebsite } from './contactInquiry.js'

export const LEAD_KINDS = ['booking_request', 'booking_confirmed', 'inquiry']
export const LEAD_LOCALES = ['en', 'es', 'fr', 'ar']
export const LIMITS = { name: 100, email: 254, website: 200, message: 2000 }
export const MIN_MESSAGE = 10

/* One lead id per visit to the form (crypto.randomUUID in the browser): it ties a booking confirmation to its request and is the Resend idempotency key. */
export const LEAD_ID_RE = /^[A-Za-z0-9-]{16,64}$/

/* Calendly identifiers posted by the embed (calendly.event_scheduled): only these exact shapes are accepted, so nothing else can be smuggled into the email or the API call. */
export const CALENDLY_EVENT_URI_RE = /^https:\/\/api\.calendly\.com\/scheduled_events\/[A-Za-z0-9-]{8,64}$/
export const CALENDLY_INVITEE_URI_RE = /^https:\/\/api\.calendly\.com\/scheduled_events\/[A-Za-z0-9-]{8,64}\/invitees\/[A-Za-z0-9-]{8,64}$/

const WEBSITE_RE = /^(https?:\/\/)?[^\s/@.]+(\.[^\s/@.]+)*\.[^\s/@.]{2,}(\/\S*)?$/i
const HANDLE_RE = /^@[A-Za-z0-9._-]{2,60}$/

const str = (v) => (typeof v === 'string' ? v.trim() : '')

export const EMPTY_LEAD = { name: '', email: '', website: '', message: '' }

/* Trims, lower-cases the email, normalises the website ("brand.com" → "https://brand.com"; a "@handle" is kept). */
export function normalizeLead(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  return {
    name: str(src.name),
    email: str(src.email).toLowerCase(),
    website: normalizeWebsite(src.website),
    message: str(src.message),
  }
}

/* { field: code } for every problem. Codes: required | invalid | tooLong | tooShort (localized in src/i18n/roadmapCopy.js).
   `withMessage`: the message form (Option B) requires the message; the booking form has no message field. */
export function validateLead(raw, { withMessage = false } = {}) {
  const v = normalizeLead(raw)
  const e = {}
  if (!v.name) e.name = 'required'
  else if (v.name.length > LIMITS.name) e.name = 'tooLong'

  if (!v.email) e.email = 'required'
  else if (v.email.length > LIMITS.email || !EMAIL_RE.test(v.email)) e.email = 'invalid'

  if (v.website) {
    if (v.website.length > LIMITS.website) e.website = 'tooLong'
    else if (!HANDLE_RE.test(v.website) && !WEBSITE_RE.test(v.website)) e.website = 'invalid'
  }

  if (withMessage) {
    if (!v.message) e.message = 'required'
    else if (v.message.length < MIN_MESSAGE) e.message = 'tooShort'
    else if (v.message.length > LIMITS.message) e.message = 'tooLong'
  }
  return e
}

/* ── attribution the browser may send (never personal data) ─────────────────────────────── */
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']
export const ADS_CLICK_VALUES = ['google', 'microsoft', 'meta', 'tiktok']
const PATH_RE = /^\/[A-Za-z0-9/_.-]{0,160}$/
const HOST_RE = /^[a-z0-9.-]{3,120}$/

/* Accepts only: the five utm_* strings (≤ 100 chars), a site path for the landing page, a bare referrer host name, and which ad network's click id was on the
   landing URL (a word from ADS_CLICK_VALUES, never the identifier itself). Everything else is dropped. */
export function normalizeAttribution(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const out = {}
  for (const k of UTM_KEYS) if (typeof src[k] === 'string' && src[k].trim()) out[k] = src[k].trim().replace(/[\r\n]+/g, ' ').slice(0, 100)
  if (typeof src.landing_page === 'string' && PATH_RE.test(src.landing_page)) out.landing_page = src.landing_page
  if (typeof src.referrer === 'string' && HOST_RE.test(src.referrer)) out.referrer = src.referrer
  if (ADS_CLICK_VALUES.includes(src.ads_click)) out.ads_click = src.ads_click
  return out
}

const ADS_NAMES = { google: 'Google Ads', microsoft: 'Microsoft Ads', meta: 'Meta ads', tiktok: 'TikTok ads' }

/* One readable "traffic source" line for the owner and the analytics parameters: utm source / medium first, then an ad click id, then the referrer, else direct. */
export function trafficSource(attr = {}) {
  if (attr.utm_source || attr.utm_medium) return [attr.utm_source || '(no source)', attr.utm_medium || '(no medium)'].join(' / ')
  if (attr.ads_click) return `${ADS_NAMES[attr.ads_click]} (auto-tagged click)`
  if (attr.referrer) return `${attr.referrer} (referral)`
  return 'Direct or unknown'
}

/* The page the request came from is derived from the language (a known path), never copied from the request. */
export const roadmapPathFor = (locale) => (locale === 'en' ? '/creative-growth-roadmap' : `/${locale}/creative-growth-roadmap`)
