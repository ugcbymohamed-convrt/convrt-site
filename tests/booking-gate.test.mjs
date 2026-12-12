// Run with: node --test tests/booking-gate.test.mjs
// 27 Nov 2026: no public Calendly anywhere (privacy audit). Dec 2026: the Roadmap's free strategy call embeds Calendly inline ONLY after the visitor sends
// name and email (RoadmapCalendar), never on page load and nowhere else. Also: the /scale mobile overflow is fixed at its source.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')

// Dec 2026 (docs/roadmap-free-call.md): the Roadmap's free strategy call embeds Calendly INLINE, but only after the visitor has sent name and email through
// "Continue to calendar". RoadmapCalendar is the ONE place that may reference a Calendly embed, and it is rendered only in the booking flow's calendar stage.
const CAL = 'src/components/roadmap/RoadmapCalendar.jsx'

test('RoadmapCalendar: inline embed with prefill, never hides Calendly\'s own cookie banner, third-party notice, new-tab and email fallbacks', () => {
  const s = read(CAL)
  assert.match(s, /searchParams\.set\('embed_type', 'Inline'\)/)
  assert.match(s, /searchParams\.set\('embed_domain', hostname\)/)
  assert.match(s, /searchParams\.set\('name', /)
  assert.match(s, /searchParams\.set\('email', /)
  assert.ok(!/searchParams\.set\(\s*['"]hide_gdpr_banner/.test(s), 'Calendly\'s cookie banner is never suppressed')
  assert.ok(!/assets\.calendly\.com|widget\.js/.test(s), 'no Calendly widget script: a plain iframe only')
  assert.match(s, /copy\.booking\.thirdParty/, 'the third-party notice is shown above the frame')
  assert.match(s, /target="_blank"/)
  assert.match(s, /rel="noopener noreferrer"/)
  assert.match(s, /<EmailLine /, 'the email alternative stays')
  assert.ok(!/isTrackingAllowed|consent/i.test(s.replace(/\/\*[\s\S]*?\*\//g, '')), 'the booking never depends on the site analytics choice')
})

test('RoadmapCalendar: Calendly messages are accepted only from https://calendly.com AND from the page\'s own frame; a booking is confirmed once per lead', () => {
  const s = read(CAL)
  assert.match(s, /CALENDLY_ORIGIN = 'https:\/\/calendly\.com'/)
  assert.match(s, /if \(e\.origin !== CALENDLY_ORIGIN\) return/)
  assert.match(s, /if \(!frameRef\.current \|\| e\.source !== frameRef\.current\.contentWindow\) return/)
  assert.match(s, /confirmedLeads\.has\(leadId\)/)
  assert.match(s, /calendly\.event_scheduled/)
  assert.match(s, /kind: 'booking_confirmed'/)
})

test('the calendar loads only after the details are sent: RoadmapStart renders it in the calendar stage only, nothing else imports it', () => {
  const start = read('src/components/roadmap/RoadmapStart.jsx')
  const at = start.indexOf('<RoadmapCalendar')
  assert.ok(at > 0)
  assert.match(start.slice(Math.max(0, at - 200), at), /if \(stage === 'calendar'\)/)
  assert.match(start, /useState\('form'\)/, 'the booking flow starts on the form, not the calendar')
  for (const f of walk(path.join(ROOT, 'src'))) {
    if (!/\.jsx?$/.test(f) || f.endsWith('RoadmapCalendar.jsx') || f.endsWith('RoadmapStart.jsx')) continue
    assert.ok(!/RoadmapCalendar/.test(fs.readFileSync(f, 'utf8')), `${path.relative(ROOT, f)} does not use the calendar`)
  }
})

test('no Calendly iframe, widget script, message listener, early connection or session key exists anywhere else in the app', () => {
  for (const f of walk(path.join(ROOT, 'src'))) {
    if (/\/i18n\/|content\/(legal|trustPages)/.test(f) || !/\.jsx?$/.test(f) || f.endsWith('RoadmapCalendar.jsx')) continue // dictionaries and the legal documents only NAME Calendly in text
    const s = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') // code only, not comments
    assert.ok(!/<iframe[^>]*calendly|embed_type|embed_domain/i.test(s), `${f}: no Calendly embed`)
    assert.ok(!/assets\.calendly\.com/.test(s), `${f}: no Calendly widget script`)
    assert.ok(!/calendly\.event_scheduled|calendly\.date_and_time_selected/.test(s), `${f}: no Calendly postMessage listener`)
    assert.ok(!/convrt_calendly_requested|CalendlyGate/.test(s), `${f}: the old click-to-load gate and its session key are gone`)
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'src/components/booking/CalendlyGate.jsx')), 'CalendlyGate stays removed')
  assert.ok(!/<link[^>]+calendly|preconnect[^>]+calendly|dns-prefetch[^>]+calendly/i.test(read('index.html')), 'no early connection to Calendly')
  // Owner decision (27 Nov 2026): no unrestricted public booking. The /scale booking modal and its helper are gone too.
  for (const f of ['src/components/scale/BookingModal.jsx', 'src/lib/bookingModal.js']) assert.ok(!fs.existsSync(path.join(ROOT, f)), `${f} was removed`)
  // The questionnaire and its link-out booking step are gone (Dec 2026).
  for (const f of ['src/components/roadmap/RoadmapApplication.jsx', 'src/components/roadmap/RoadmapBooking.jsx', 'src/lib/roadmapQualification.js', 'src/lib/roadmapQuestions.js']) assert.ok(!fs.existsSync(path.join(ROOT, f)), `${f} was removed`)
})
function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) }

test('events: Roadmap booking steps are tracked through roadmapTrack; the /scale modal events stay retired', () => {
  const s = read(CAL)
  for (const ev of ['roadmap_calendar_opened', 'roadmap_calendar_viewed', 'roadmap_time_selected', 'roadmap_booking_confirmed', 'roadmap_calendar_error', 'calendar_newtab_click']) assert.ok(s.includes(`'${ev}'`), `${ev} is tracked in the calendar`)
  for (const ev of ['booking_completed', 'calendar_load_click', 'booking_flow_opened']) {
    for (const f of walk(path.join(ROOT, 'src'))) if (/\.jsx?$/.test(f)) assert.ok(!new RegExp(`(trackEvent|roadmapTrack(Once)?)\\(\\s*['"]${ev}['"]`).test(fs.readFileSync(f, 'utf8')), `${ev} is retired (${path.relative(ROOT, f)})`)
  }
  // /scale no longer books anything: its CTAs open the Roadmap, keeping the existing primary_cta_click event.
  const cta = read('src/components/scale/ScaleCtaButton.jsx')
  assert.ok(cta.includes("trackEvent('primary_cta_click', { page: 'scale', location })") && cta.includes('OFFER_PATHS.roadmap') && !/calendly|BOOKING_URL/i.test(cta))
})

test('/scale mobile overflow: fixed at the overflowing element (the hero glow), no blanket overflow rule on the page', () => {
  const hero = read('src/components/scale/ScaleHero.jsx')
  assert.match(hero, /className="relative overflow-x-clip"/, 'the hero section clips only horizontally, so its sticky layout and vertical glow are untouched')
  assert.match(hero, /h-\[520px\] w-\[1100px\] -translate-x-1\/2 rounded-full bg-lime\/\[0\.09\] blur-\[160px\]/, 'the glow keeps its size, position and colour')
  const page = read('src/ScalePage.jsx')
  assert.ok(!/overflow-x-hidden|overflow-hidden/.test(page.split('return')[1] ?? ''), 'no blanket overflow rule on the page root')
  const css = read('src/index.css')
  assert.ok(!/(html|body)\s*\{[^}]*overflow-x:\s*(hidden|clip)/.test(css), 'no global overflow-x rule')
})
