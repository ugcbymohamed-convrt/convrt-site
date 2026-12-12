/* ─────────────────────────────────────────────
   Roadmap funnel analytics (Dec 2026). Every event goes through trackEvent() (src/lib/analytics.js), so it is pushed ONLY with analytics/marketing consent, carries
   page_path + landing_page, and is de-duplicated within 750 ms. Full list, triggers and GA4 recommendations: docs/roadmap-free-call.md.

   Parameters added here, never personal data: locale, conversion_path (booking | message), cta_location (hero | footer | switcher | …) when given, and the campaign
   context of the visit (traffic_source, traffic_medium, traffic_campaign: utm_* values or the ad network / referrer host; see trafficParams below). No name, email,
   website, message, Calendly identifier or free text ever goes into an event.

   trackOnce(): milestone events (form started, details submitted, calendar opened/loaded, time selected, booking confirmed, message sent) fire at most once per key and
   page load, whatever re-renders, repeated Calendly callbacks or double submits happen.
───────────────────────────────────────────── */

import { leadAttribution, trackEvent } from './analytics.js'
import { currentLocale } from '../i18n/locale.js'

const ADS = { google: 'google', microsoft: 'bing', meta: 'facebook', tiktok: 'tiktok' }

export function trafficParams() {
  const a = leadAttribution()
  const out = {}
  const source = a.utm_source || (a.ads_click && ADS[a.ads_click]) || a.referrer
  const medium = a.utm_medium || (a.ads_click ? 'cpc' : a.referrer ? 'referral' : '')
  if (source) out.traffic_source = source
  if (medium) out.traffic_medium = medium
  if (a.utm_campaign) out.traffic_campaign = a.utm_campaign
  return out
}

export function roadmapTrack(name, params = {}) {
  try {
    trackEvent(name, { locale: currentLocale(), ...trafficParams(), ...params })
  } catch {
    /* analytics must never break the page or a submission */
  }
}

const fired = new Set()
export function roadmapTrackOnce(key, name, params) {
  if (fired.has(key)) return
  fired.add(key)
  roadmapTrack(name, params)
}

/* Test hook. */
export const __resetRoadmapTracking = () => fired.clear()
