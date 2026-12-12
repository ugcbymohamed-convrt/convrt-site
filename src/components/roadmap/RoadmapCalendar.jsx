import { useEffect, useRef, useState } from 'react'
import { ROADMAP_BOOKING_URLS, ROADMAP_BOOKING_URL } from '../../config.js'
import { withUtm } from '../../lib/analytics.js'
import { scrollToElement } from '../../lib/scroll.js'
import { submitRoadmapLead } from '../../lib/roadmapLeadSubmit.js'
import { roadmapTrack, roadmapTrackOnce } from '../../lib/roadmapTracking.js'
import EmailLine from './EmailLine.jsx'

/* ─────────────────────────────────────────────
   Option A, step 2: the embedded Calendly calendar (Dec 2026, docs/roadmap-free-call.md).

   PRIVACY. This replaces the 27 Nov 2026 link-out (docs/booking-embed-and-cookies.md) at the owner's request (brief of 12 Dec 2026). Nothing from Calendly is loaded
   until the visitor has explicitly pressed "Continue to calendar" (this component does not exist before that), the notice above the frame says Calendly is a separate
   company with its own cookies, Calendly's own cookie banner is NOT suppressed (no hide_gdpr_banner), and the new-tab link and email remain. No Calendly script: a plain
   iframe of the booking page, the same as Calendly's inline embed produces.

   PREFILL. Calendly reads `name` and `email` from the booking URL (its documented prefill parameters), so the visitor does not type them again. They go only to
   Calendly, inside the frame's address; they are not put in the page URL, the new-tab link, analytics or storage. utm_* pass through as before (withUtm).

   EVENTS. Calendly posts `calendly.*` messages to the page when `embed_domain` and `embed_type` are in the URL. Accepted only from https://calendly.com AND from this
   frame's own window:
     calendly.profile_page_viewed / event_type_viewed → the calendar loaded         (roadmap_calendar_viewed, once)
     calendly.date_and_time_selected                 → a time was chosen          (roadmap_time_selected, once)
     calendly.event_scheduled                         → THE booking               (roadmap_booking_confirmed, once per lead + owner email via the server)
     calendly.page_height                             → frame height (no inner scrollbar)
   Calendly reports no "abandoned" or "closed" event: abandonment = a booking request with no confirmation.
   No Calendly message within LOAD_TIMEOUT_MS → roadmap_calendar_error (timeout) and the new-tab / email fallback is highlighted.
───────────────────────────────────────────── */

const CALENDLY_ORIGIN = 'https://calendly.com'
const LOAD_TIMEOUT_MS = 12000
const confirmedLeads = new Set() // survives re-mounts (switching options, editing details) within the page load

export function buildEmbedUrl(base, { name, email, hostname }) {
  const url = new URL(base)
  url.searchParams.set('embed_domain', hostname)
  url.searchParams.set('embed_type', 'Inline')
  url.searchParams.set('hide_event_type_details', '1')
  url.searchParams.set('background_color', '111113')
  url.searchParams.set('text_color', 'fafafa')
  url.searchParams.set('primary_color', 'd5ff40')
  if (name) url.searchParams.set('name', name)
  if (email) url.searchParams.set('email', email)
  return withUtm(url.toString())
}

export default function RoadmapCalendar({ copy, locale, leadId, leadCaptured, fields, ctaLocationRef, headingRef, onEdit }) {
  const base = ROADMAP_BOOKING_URLS[locale] || ROADMAP_BOOKING_URL
  const frameRef = useRef(null)
  const [src] = useState(() => buildEmbedUrl(base, { name: fields.name, email: fields.email, hostname: window.location.hostname }))
  const [loaded, setLoaded] = useState(false)
  const [slow, setSlow] = useState(false)
  const [booked, setBooked] = useState(() => confirmedLeads.has(leadId))
  const [height, setHeight] = useState(null)
  const loadedRef = useRef(false)

  // Calendar opened = the frame is being requested (after the explicit submit). Once per lead.
  useEffect(() => {
    roadmapTrackOnce(`calendar:open:${leadId}`, 'roadmap_calendar_opened', { conversion_path: 'booking', lead_captured: leadCaptured ? 'yes' : 'no' })
    headingRef.current?.focus({ preventScroll: true })
    scrollToElement(document.getElementById('start'), { block: 'start' })
  }, [leadId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (loadedRef.current) return
      setSlow(true)
      roadmapTrackOnce(`calendar:error:${leadId}`, 'roadmap_calendar_error', { conversion_path: 'booking', error_type: 'timeout' })
    }, LOAD_TIMEOUT_MS)
    return () => window.clearTimeout(t)
  }, [leadId])

  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== CALENDLY_ORIGIN) return
      if (!frameRef.current || e.source !== frameRef.current.contentWindow) return
      const name = e.data?.event
      if (typeof name !== 'string' || !name.startsWith('calendly.')) return

      if (!loadedRef.current) {
        loadedRef.current = true
        setLoaded(true)
        setSlow(false)
        roadmapTrackOnce(`calendar:loaded:${leadId}`, 'roadmap_calendar_viewed', { conversion_path: 'booking' })
      }
      if (name === 'calendly.page_height') {
        const h = parseInt(String(e.data?.payload?.height || ''), 10)
        if (h > 0) setHeight(Math.min(Math.max(h, 640), 1600))
      } else if (name === 'calendly.date_and_time_selected') {
        roadmapTrackOnce(`calendar:time:${leadId}`, 'roadmap_time_selected', { conversion_path: 'booking' })
      } else if (name === 'calendly.event_scheduled') {
        if (confirmedLeads.has(leadId)) return // repeated callbacks: one booking, one event, one email
        confirmedLeads.add(leadId)
        setBooked(true)
        roadmapTrack('roadmap_booking_confirmed', { conversion_path: 'booking', cta_location: ctaLocationRef.current, lead_captured: leadCaptured ? 'yes' : 'no' })
        const eventUri = String(e.data?.payload?.event?.uri || '')
        const inviteeUri = String(e.data?.payload?.invitee?.uri || '')
        const report = () => submitRoadmapLead({ kind: 'booking_confirmed', locale, leadId, fields, ctaLocation: ctaLocationRef.current, leadCaptured, eventUri, inviteeUri })
        // The booking itself is already made in Calendly: the owner notification is best effort (one retry), and never shown as an error to the visitor.
        report().catch(() => window.setTimeout(() => report().catch(() => {}), 3000))
        window.requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }))
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [leadId]) // eslint-disable-line react-hooks/exhaustive-deps

  const newTab = withUtm(base)

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <h3 ref={headingRef} tabIndex={-1} className={`font-display text-xl font-bold text-ink outline-none sm:text-2xl ${locale === 'ar' ? 'leading-[1.4]' : 'leading-snug tracking-display'}`}>
          {booked ? copy.booking.confirmedHeading : copy.booking.calendarHeading}
        </h3>
        {!booked && (
          <button type="button" onClick={onEdit} className="shrink-0 pt-1 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime">
            {copy.booking.editDetails}
          </button>
        )}
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-muted" role="status">{booked ? copy.booking.confirmedBody : copy.booking.calendarIntro}</p>
      {!booked && <p className="mt-2 text-xs leading-relaxed text-ink-subtle">{copy.booking.thirdParty}</p>}

      <div
        className={`relative -mx-3 mt-5 overflow-hidden border-y border-hairline bg-[#111113] sm:mx-0 sm:rounded-2xl sm:border ${height ? '' : 'h-[700px] sm:h-[680px]'}`}
        style={height ? { height: `${height}px` } : undefined}
      >
        {!loaded && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-ink-subtle" aria-hidden="true">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime motion-reduce:animate-none" />
            {copy.booking.loading}
          </div>
        )}
        {/* "Loaded" waits for Calendly's own message: an error page fires the frame's load event too. */}
        <iframe
          ref={frameRef}
          title={copy.booking.frameTitle}
          src={src}
          className="relative block h-full w-full transition-opacity duration-300 motion-reduce:transition-none"
          style={{ opacity: loaded ? 1 : 0.001 }}
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>

      <div className={`mt-4 text-sm leading-relaxed ${slow ? 'text-ink' : 'text-ink-subtle'}`} role={slow ? 'alert' : undefined}>
        {slow ? copy.booking.slow : copy.booking.notLoading}{' '}
        <a
          href={newTab}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => roadmapTrack('calendar_newtab_click', { page: 'roadmap', conversion_path: 'booking' })}
          className="font-semibold text-lime underline underline-offset-4"
        >{copy.booking.openNewTab}</a>
      </div>
      <div className="mt-1"><EmailLine copy={copy} prefix={copy.booking.orEmail} location="calendar_fallback" /></div>
    </div>
  )
}
