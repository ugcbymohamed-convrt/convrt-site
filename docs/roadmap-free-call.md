# Free Creative Growth Roadmap: free strategy call (Dec 2026)

Branch `roadmap-free-call`. **Not in Production** until the owner approves it.

The Roadmap (`/creative-growth-roadmap`, `/es/…`, `/fr/…`, `/ar/…`) no longer has a qualification questionnaire. Every brand can
either **book a free strategy call** (five personalised ad concepts are presented on the call) or **send a message**. The Free
Video Production application (`/risk-free`), the referral program and the free hooks keep their own forms and qualification;
nothing about them changed.

## What the page is made of

| Piece | File |
|---|---|
| Page order: Hero → Start (both paths) → What you'll get → Example concept → Trust → FAQ → Final CTA | `src/RoadmapPage.jsx` |
| Hero (eyebrow, H1, two CTAs, reassurance) | `src/components/roadmap/RoadmapHero.jsx` |
| The two CTAs used everywhere (hero, final, nav) | `src/components/roadmap/RoadmapCtas.jsx` (`openRoadmapStart(mode, location)`) |
| The ONE form area, `#start`: tabs "Book a call" / "Send a message", shared field values | `src/components/roadmap/RoadmapStart.jsx` |
| The embedded Calendly calendar (loaded only after the booking details are sent) | `src/components/roadmap/RoadmapCalendar.jsx` |
| Benefits, illustrative example, trust, final CTA | `src/components/roadmap/RoadmapSections.jsx` |
| FAQ (5 questions) | `src/components/roadmap/RoadmapFAQ.jsx` |
| All copy, four languages (en / es / fr / ar) | `src/i18n/roadmapCopy.js` |
| Field rules shared by browser and server | `src/lib/roadmapLead.js` |
| Browser → server call | `src/lib/roadmapLeadSubmit.js` |
| Analytics helper (adds locale and traffic source, dedupes) | `src/lib/roadmapTracking.js` |
| Server endpoint | `api/roadmap-lead.js` → `api/_lib/roadmapLead.js` |
| Calendly URL per language | `ROADMAP_BOOKING_URLS` in `src/config.js` (all four point at the English event today) |

There is only one form and at most one Calendly frame on the page. Every CTA (hero, final, nav) scrolls to `#start` and selects
the right tab; switching tabs keeps what was typed in name, email and website.

## The two paths

```mermaid
flowchart TD
  A[Visitor on the Roadmap page] -->|"Book my free strategy call"| B[Booking tab: name, email, optional website]
  A -->|"Send us a message"| M[Message tab: name, email, optional website, message]
  B -->|Continue to calendar| C{POST /api/roadmap-lead kind=booking_request}
  C -->|accepted| E1[Email to owner: New Roadmap booking request, status Awaiting scheduling]
  C -->|accepted| D[Calendly loads in the page, name and email prefilled]
  C -->|failed| F[Notice: we could not save your details. Retry, or continue to the calendar anyway, or email us]
  F -->|continue anyway| D
  D -->|visitor picks a time and schedules| G[Calendly event_scheduled message]
  G --> H{POST /api/roadmap-lead kind=booking_confirmed, Calendly event + invitee URIs}
  H -->|server checks the booking with the Calendly API| E2[Email to owner: Roadmap booking CONFIRMED, same lead id]
  G --> I[On-page confirmation]
  D -->|calendar slow or blocked| J[Open the calendar in a new tab, or email us]
  M -->|Send my message| K{POST /api/roadmap-lead kind=inquiry}
  K -->|accepted| E3[Email to owner: New Roadmap inquiry]
  K -->|accepted| L[On-page confirmation]
  K -->|failed| N[Error with Retry, same lead id, plus email link]
```

## Where leads go (system of record)

There is **no database** on this site. The owner's inbox is the system of record, exactly like the contact form and the project
application:

- Every accepted booking request, confirmed booking and message is one email from Resend to `NOTIFY_EMAIL_TO`
  (default `mohamed@convrt.studio`, `api/_lib/notify.js` defaults reused).
- Subjects: `New Roadmap booking request — CONVRT Studio · <name>`, `Roadmap booking CONFIRMED — CONVRT Studio · <name>`,
  `New Roadmap inquiry — CONVRT Studio · <name>`.
- Each email shows type, booking status, conversion path, name, email, website, language, page, button used, traffic source,
  campaign, other campaign details, original landing page (only with analytics consent), the time (Madrid and ISO) and the
  **lead id**.
- Calendly keeps its own record of every booking.
- Nothing goes to MailerLite. No lead is subscribed to marketing or follow-up sequences. No email goes to the visitor from us
  (Calendly sends its own booking confirmation).

### Duplicates

- Every request carries a lead id made in the browser. Resend gets an `Idempotency-Key` of `convrt-roadmap-<kind>/<lead id>`, so
  a retry, double click or network repeat within 24 hours never sends a second email (a 409 from Resend is treated as already
  sent).
- The browser blocks double submits, keeps the same lead id when the same details are retried, and makes a new one only when the
  details change.
- `event_scheduled` is handled once per lead (module-level set), and the message is accepted only from `https://calendly.com`
  and from the page's own Calendly frame.

### How an incomplete booking is identified

A booking request email says **"Awaiting scheduling"** and tells the reader: if no "Roadmap booking CONFIRMED" email with the
same lead id follows, it is an incomplete booking request. So:

- **Booking request email with no CONFIRMED email with the same lead id = incomplete** (the visitor left the calendar,
  closed the tab, or booked in a new tab, which the page cannot see; check Calendly before following up).
- A booking is never marked confirmed from the browser alone. With `CALENDLY_API_TOKEN` set, the server looks up the Calendly
  invitee and event and the CONFIRMED email shows Calendly's own name, email, start time and whether it was cancelled. Without
  the token the email says "Reported by the embedded Calendly calendar on the page (not verified on the server)".
- In GA4, `roadmap_booking_request_success` counts requests and `roadmap_booking_confirmed` counts bookings; the gap is the
  incomplete count.

### If durable storage is wanted later (needs owner setup and possibly cost)

The simplest compatible options, in order, none added on this branch:

1. **Gmail label/filter** on the three subjects (free, no code): gives a searchable lead list today.
2. **Google Sheet via Apps Script web app** (free): the endpoint would POST the same fields to a Sheet; needs the owner to create
   the Sheet and the script and store its URL as an env var.
3. **Upstash Redis / Vercel KV** (free tier, then paid): would also allow rate limiting and automatic matching of requests to
   bookings; needs a Vercel integration set up by the owner.
4. **Calendly webhook** (`invitee.created`, `invitee.canceled`): reconciles bookings made in a new tab too. Calendly's plan
   requirements for webhooks must be checked by the owner before relying on it.

## Analytics

All events go through `trackEvent` (`src/lib/analytics.js`): they reach the `dataLayer` only when analytics consent is given,
carry `page_path` and (with consent) `landing_page`, and repeat within 750 ms is dropped. `roadmapTrack` adds `locale` and
`traffic_source`, `traffic_medium`, `traffic_campaign` (from the first-touch UTM parameters, or `ads_click` / the referrer's
domain when no UTM is present). `roadmapTrackOnce` fires a step once per lead. **No name, email, website, message or click
identifier is ever sent.** Analytics never blocks a form: every call is wrapped and the form works with consent denied.

| Step | Event | Extra parameters | Fires |
|---|---|---|---|
| Page view | `roadmap_page_view` | locale, traffic_* | page load |
| Booking CTA | `roadmap_apply_click` | conversion_path=booking, cta_location (hero, footer, nav, switcher) | click (existing name kept) |
| Message CTA | `roadmap_message_click` | conversion_path=message, cta_location | click |
| Booking form start | `roadmap_form_started` | conversion_path=booking | first edit, once (existing name kept) |
| Message form start | `roadmap_message_form_started` | conversion_path=message | first edit, once |
| Details submitted (lead) | `roadmap_booking_request_success` | conversion_path, cta_location | after the server accepted the request, once per lead |
| Calendar opened | `roadmap_calendar_opened` | lead_captured yes/no | calendar shown, once per lead |
| Calendar loaded | `roadmap_calendar_viewed` | | first message from the Calendly frame (existing name kept) |
| Time selected | `roadmap_time_selected` | | Calendly `date_and_time_selected` |
| Booking confirmed | `roadmap_booking_confirmed` | cta_location, lead_captured | Calendly `event_scheduled`, once per lead (existing name kept) |
| Message sent (inquiry) | `roadmap_message_success` | cta_location | after the server accepted the message, once per lead |
| Email link | `roadmap_email_click` | cta_location | click on the direct email link |
| Form failure | `roadmap_form_error` | conversion_path, error_type (validation, invalid, network, unavailable, rate_limited) | validation or server failure |
| Calendar failure | `roadmap_calendar_error` | error_type=timeout | calendar not loaded after 12 s |
| Calendar in new tab | `calendar_newtab_click` | page=roadmap | fallback link (existing name kept) |
| Case study | `case_study_click` | page=roadmap, case_study | trust section links |

Retired with the questionnaire: `roadmap_application_submitted`, `roadmap_qualified`, `roadmap_not_ready`,
`roadmap_different_business`.

Kinds of signal: **engagement** = page view, CTA clicks, form starts, calendar opened/loaded, time selected, email click;
**lead** = `roadmap_booking_request_success`; **inquiry** = `roadmap_message_success`; **confirmed booking** =
`roadmap_booking_confirmed` (and, as the source of truth, the CONFIRMED email / Calendly).

### Recommended setup (manual, by the owner; nothing was changed in GA4, GTM or Google Ads)

**GTM** (the container forwards only the events its triggers list):

1. Data Layer Variables: `locale`, `conversion_path`, `cta_location`, `lead_captured`, `error_type`, `traffic_source`,
   `traffic_medium`, `traffic_campaign` (plus the existing `page_path`, `landing_page`, `page`).
2. Trigger *Custom Event*, regex, name **CONVRT Roadmap**:
   `^(roadmap_(page_view|apply_click|message_click|form_started|message_form_started|booking_request_success|calendar_opened|calendar_viewed|time_selected|booking_confirmed|message_success|email_click|form_error|calendar_error)|calendar_newtab_click)$`
3. Add the trigger to the existing GA4 event tag (Event Name `{{Event}}`) and the variables above as event parameters.
4. In GA4, register those parameters as event-scoped custom dimensions.

**GA4 key events:** `roadmap_booking_confirmed` (primary), `roadmap_booking_request_success` (secondary lead),
`roadmap_message_success` (secondary inquiry). Leave the engagement events as normal events.

**Google Ads conversions** (import from GA4): `roadmap_booking_confirmed` as the **primary** conversion for bidding;
`roadmap_booking_request_success` and `roadmap_message_success` as **secondary** (observation only) so they do not inflate
bidding. Count: *One*. Do this in a separate change from this release.

**Funnel exploration (GA4 → Explore → Funnel):** `roadmap_page_view` → `roadmap_apply_click` → `roadmap_form_started` →
`roadmap_booking_request_success` → `roadmap_calendar_viewed` → `roadmap_time_selected` → `roadmap_booking_confirmed`; a second
funnel for messages: `roadmap_page_view` → `roadmap_message_click` → `roadmap_message_form_started` → `roadmap_message_success`.
Breakdown by `locale` and `traffic_source`.

**Google Ads tracking template (recommended, not changed):** add UTM parameters to the final URL suffix so every lead email
shows the campaign: `utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_content={creative}&utm_term={keyword}`.
Without it, ads traffic shows as `ads_click: google` with no campaign.

## Calendly

- The calendar is embedded inline (`embed_type=Inline`, `embed_domain`) only after "Continue to calendar"; nothing from Calendly
  loads before that or on any other page. Name and email are prefilled through URL parameters; UTM parameters are passed on.
- Calendly's own cookie banner is **not** hidden (`hide_gdpr_banner` is never set) and a short third-party notice is shown above
  the frame. This reverses the 27 Nov 2026 link-out-only decision (`docs/booking-embed-and-cookies.md`) because the owner's brief
  asked for an embedded calendar; the Privacy Policy (4 languages) was updated to describe it.
- Fallbacks: a "slow to load" notice after 12 s, "Open the calendar in a new tab", the direct email link, and "Edit my details".

Owner checks in Calendly:

- The event is titled "20-minute strategy call" but its duration shows **15 min**: align them.
- Calendly has no Arabic booking page. For Spanish and French, create one event type per language (booking page language set
  in the event), then put the URLs in `ROADMAP_BOOKING_URLS`. Arabic visitors are told the page may appear in English.
- Brand colours passed in the URL did not apply (likely a paid-plan feature).

## Environment variables (Vercel Preview and Production)

| Variable | Needed for | Without it |
|---|---|---|
| `RESEND_API_KEY` | all three emails (already used by the other forms) | the endpoint answers 503, the visitor sees the failure notice and can continue to the calendar or email |
| `NOTIFY_EMAIL_TO`, `NOTIFY_EMAIL_FROM` | recipient and sender (shared with the other alerts) | defaults in `api/_lib/notify.js` |
| `CALENDLY_API_TOKEN` (new, Calendly personal access token, read-only use) | verifying a confirmed booking on the server | CONFIRMED email is labelled "not verified" |
| `ROADMAP_LEAD_DRY_RUN=1` | local testing only: validates, builds the email, sends nothing | — |

## Limitations

- No per-IP rate limiting (needs storage); spam protection = honeypot, same-origin check, 16 KB body limit, server validation,
  idempotency.
- Bookings made in a new tab are not seen by the page; they appear in Calendly only (a webhook would fix this).
- The on-page confirmation relies on Calendly's `event_scheduled` browser message.
- Calendly's own scripts and cookies inside the frame are outside the site's consent banner.
