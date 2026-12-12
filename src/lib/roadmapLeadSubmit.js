/* Browser side of POST /api/roadmap-lead (api/_lib/roadmapLead.js). Resolves { delivered, dryRun, verified } on a confirmed answer; rejects with an Error whose
   `.kind` is invalid | rate_limited | unavailable | network (`.fields` lists the rejected fields when kind is "invalid"). Talks only to our own endpoint. */

import { leadAttribution } from './analytics.js'

const ENDPOINT = '/api/roadmap-lead'
const TIMEOUT_MS = 15000

const fail = (kind, extra) => Object.assign(new Error(kind), { kind, ...extra })

/* A random id per lead (ties a booking confirmation to its request; Resend idempotency key). */
export function newLeadId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  } catch { /* fall through */ }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`
}

export async function submitRoadmapLead({ kind, locale, leadId, fields, honeypot = '', ctaLocation, leadCaptured, eventUri, inviteeUri }) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let res
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ kind, locale, leadId, fields, hpCheck: honeypot, ctaLocation, leadCaptured, eventUri, inviteeUri, attribution: leadAttribution() }),
      signal: controller.signal,
      keepalive: kind === 'booking_confirmed', // the visitor may leave right after booking
    })
  } catch {
    throw fail('network')
  } finally {
    clearTimeout(timer)
  }
  let data = null
  try {
    data = await res.json()
  } catch { /* non-JSON answer (proxy page) */ }
  if (res.ok && data?.ok === true) return { delivered: data.delivered === true, dryRun: data.dryRun === true, verified: data.verified === true }
  if (res.status === 422) throw fail('invalid', { fields: Array.isArray(data?.fields) ? data.fields : [] })
  if (data?.error === 'rate_limited') throw fail('rate_limited')
  throw fail('unavailable')
}
