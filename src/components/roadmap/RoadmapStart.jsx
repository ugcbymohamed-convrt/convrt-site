import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { PRIVACY_POLICY_URL } from '../../config.js'
import { EMPTY_LEAD, LIMITS, validateLead } from '../../lib/roadmapLead.js'
import { newLeadId, submitRoadmapLead } from '../../lib/roadmapLeadSubmit.js'
import { roadmapTrack, roadmapTrackOnce } from '../../lib/roadmapTracking.js'
import { scrollToElement } from '../../lib/scroll.js'
import { isRtlPage, stepOfArrow } from '../../lib/rtl.js'
import { useTrustLinks } from '../../i18n/trustLinks.js'
import { fieldError } from '../../i18n/roadmapCopy.js'
import { START_EVENT, primaryBtn } from './RoadmapCtas.jsx'
import RoadmapCalendar from './RoadmapCalendar.jsx'
import EmailLine from './EmailLine.jsx'

/* ─────────────────────────────────────────────
   THE CONVERSION PANEL (#start): the ONE place where the Roadmap's two options live (Dec 2026, docs/roadmap-free-call.md). The hero and final buttons only open it.

   Option A, "Book a free call": name, email, optional website → "Continue to calendar" → POST booking_request (owner email "New Roadmap booking request") → the embedded
   Calendly calendar, prefilled with the name and email. If saving the details fails, the visitor can still continue to the calendar (or retry): a lead is never lost to
   our own outage, and the booking confirmation later carries the details anyway. Calendly's "event scheduled" message → owner email "Roadmap booking CONFIRMED" + a
   confirmation message here.
   Option B, "Send a message": the same three fields + the message → POST inquiry (owner email "New Roadmap inquiry").

   • Both panels stay mounted (the inactive one is `hidden`), so switching keeps what was typed and never reloads an open calendar. Name, email and website are shared.
   • Nothing is sent before an explicit submit; values live in memory only (no storage).
   • Duplicates: a synchronous in-flight ref + a disabled button; the server's Resend idempotency key per lead id stops anything that still gets through.
   • Success is shown, and the conversion event fired, only after the server accepted the request.
───────────────────────────────────────────── */

const fieldBase =
  'block w-full min-h-[54px] rounded-2xl border bg-white/[0.035] px-4 py-3.5 text-[16px] text-ink placeholder:text-ink-subtle transition-[border-color,background-color,box-shadow] duration-200 ' +
  'hover:border-ink-subtle/50 focus:border-lime/70 focus:bg-white/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-lime/30 read-only:opacity-70 motion-reduce:transition-none'
const inputClass = (invalid) => `${fieldBase} ${invalid ? 'border-coral/70' : 'border-hairline-strong'}`

const ORDER = ['name', 'email', 'website', 'message']

function ErrorRow({ id, children }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-[13px] font-medium leading-snug text-coral">
      <svg viewBox="0 0 16 16" className="mt-[2px] h-3.5 w-3.5 shrink-0" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 4.7v3.6M8 10.8v.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span>{children}</span>
    </p>
  )
}

/* One labelled input. `ltr`: email / website stay left-to-right in Arabic (aligned to the right edge so the column reads naturally). */
function Field({ form, name, copy, required, error, value, onChange, readOnly, ltr, multiline, autoComplete, type = 'text', inputMode }) {
  const uid = useId()
  const id = `${uid}-${form}-${name}`
  const errId = `${id}-error`
  const f = copy.fields[name]
  const rtl = isRtlPage()
  const common = {
    id,
    name,
    'data-field': name,
    value,
    readOnly,
    placeholder: f.placeholder,
    maxLength: LIMITS[name],
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errId : undefined,
    'aria-required': required || undefined,
    onChange: (e) => onChange(name, e.target.value),
  }
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-ink">
        {f.label}{' '}
        {required ? <span className="text-lime" aria-hidden="true">*</span> : <span className="font-normal text-ink-subtle">({copy.fields.optional})</span>}
      </label>
      {multiline ? (
        <textarea {...common} rows={4} className={`${inputClass(error)} min-h-[120px] resize-y leading-relaxed`} />
      ) : (
        <input
          {...common}
          type={type}
          autoComplete={autoComplete}
          inputMode={inputMode}
          {...(ltr ? { dir: 'ltr', autoCapitalize: 'none', spellCheck: false } : {})}
          className={`${inputClass(error)} ${ltr && rtl ? 'text-right' : ''}`}
        />
      )}
      {error && <ErrorRow id={errId}>{error}</ErrorRow>}
    </div>
  )
}

/* Hidden from people and assistive tech; bots fill it. */
function Honeypot({ label, value, onChange }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
      <label>
        {label}
        <input type="text" name="hpCheck" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  )
}

function PrivacyNote({ copy, locale }) {
  const privacy = useTrustLinks()('privacy')
  if (!PRIVACY_POLICY_URL) return null
  return (
    <p className="text-xs leading-relaxed text-ink-subtle">
      {copy.privacy.before}{' '}
      <a href={privacy.href} {...(privacy.lang ? { lang: privacy.lang } : {})} className="text-ink-muted underline underline-offset-2 hover:text-lime">
        {locale !== 'en' && privacy.lang ? copy.privacy.linkEnglish : copy.privacy.link}
      </a>
      {copy.privacy.after}
    </p>
  )
}

function Spinner() {
  return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-canvas/30 border-t-canvas motion-reduce:animate-none" />
}

function Alert({ children, tone = 'error' }) {
  return (
    <div role="alert" className={`rounded-2xl border px-4 py-3.5 text-sm leading-relaxed ${tone === 'error' ? 'border-coral/40 bg-coral/[0.08] text-ink' : 'border-hairline-strong bg-white/[0.03] text-ink-muted'}`}>
      {children}
    </div>
  )
}

export default function RoadmapStart({ copy, locale }) {
  const [mode, setMode] = useState('booking') // booking | message
  const [values, setValues] = useState(EMPTY_LEAD)
  const [honeypot, setHoneypot] = useState('')
  const sectionRef = useRef(null)
  const ctaLocationRef = useRef('hero') // which button last opened the panel (sent with the lead: hero, footer or nav)
  const headingRefs = { booking: useRef(null), message: useRef(null) }

  const set = useCallback((field, value) => setValues((v) => ({ ...v, [field]: value })), [])

  /* A hero / final button asked for one option: switch to it, bring the panel into view and move focus to that form's heading (not into a field, so a phone
     keyboard does not cover the form before the visitor chose to type). */
  useEffect(() => {
    const onStart = (e) => {
      const next = e.detail?.mode === 'message' ? 'message' : 'booking'
      ctaLocationRef.current = ['footer', 'nav'].includes(e.detail?.location) ? e.detail.location : 'hero'
      setMode(next)
      window.requestAnimationFrame(() => {
        scrollToElement(sectionRef.current, { block: 'start' })
        headingRefs[next].current?.focus({ preventScroll: true })
      })
    }
    window.addEventListener(START_EVENT, onStart)
    return () => window.removeEventListener(START_EVENT, onStart)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (next) => {
    if (next === mode) return
    roadmapTrack(next === 'booking' ? 'roadmap_apply_click' : 'roadmap_message_click', { conversion_path: next, cta_location: 'switcher' })
    setMode(next)
  }

  const tabsId = useId()
  const tabId = (m) => `${tabsId}-tab-${m}`
  const panelId = (m) => `${tabsId}-panel-${m}`
  const onTabKey = (e) => {
    const step = stepOfArrow(e.key)
    if (!step) return
    e.preventDefault()
    const next = mode === 'booking' ? 'message' : 'booking'
    choose(next)
    window.requestAnimationFrame(() => document.getElementById(tabId(next))?.focus())
  }

  return (
    <section id="start" ref={sectionRef} aria-labelledby="start-heading" className="relative overflow-x-clip scroll-mt-20 py-12 md:scroll-mt-24 md:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-[620px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime/[0.05] blur-[140px]" />
      <div className="relative mx-auto max-w-2xl px-5 md:px-8">
        <div className="text-center">
          <div className="inline-flex items-center gap-2.5">
            <span className="h-px w-8 bg-lime" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-lime">{copy.start.eyebrow}</span>
            <span className="h-px w-8 bg-lime" aria-hidden="true" />
          </div>
          <h2 id="start-heading" className={`mt-4 font-display text-[1.75rem] font-bold text-ink sm:text-[2.1rem] ${locale === 'ar' ? 'leading-[1.35]' : 'leading-[1.1] tracking-display'}`}>{copy.start.heading}</h2>
        </div>

        <div className="mt-7 rounded-[28px] border border-hairline-strong bg-surface-1/90 p-2 shadow-[0_50px_110px_-50px_rgba(0,0,0,0.9)] backdrop-blur">
          {/* Option switch */}
          <div role="tablist" aria-label={copy.start.tablist} className="grid grid-cols-2 gap-1 rounded-[22px] bg-white/[0.035] p-1">
            {['booking', 'message'].map((m) => {
              const active = mode === m
              return (
                <button
                  key={m}
                  id={tabId(m)}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={panelId(m)}
                  tabIndex={active ? 0 : -1}
                  onClick={() => choose(m)}
                  onKeyDown={onTabKey}
                  className={`min-h-[48px] rounded-[18px] px-3 py-2.5 text-[14px] font-semibold leading-tight transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime sm:text-[15px] ${
                    active ? (m === 'booking' ? 'bg-lime text-canvas' : 'bg-white/[0.12] text-ink') : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {copy.start.tabs[m]}
                </button>
              )
            })}
          </div>

          <div className="px-3 pb-4 pt-6 sm:px-6 sm:pb-6">
            <div id={panelId('booking')} role="tabpanel" aria-labelledby={tabId('booking')} hidden={mode !== 'booking'}>
              <BookingFlow copy={copy} locale={locale} values={values} set={set} honeypot={honeypot} setHoneypot={setHoneypot} headingRef={headingRefs.booking} ctaLocationRef={ctaLocationRef} />
            </div>
            <div id={panelId('message')} role="tabpanel" aria-labelledby={tabId('message')} hidden={mode !== 'message'}>
              <MessageFlow copy={copy} locale={locale} values={values} set={set} honeypot={honeypot} setHoneypot={setHoneypot} headingRef={headingRefs.message} ctaLocationRef={ctaLocationRef} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* Shared form behaviour: started event on the first real input, validation, focus on the first error. */
function useLeadForm({ values, set, withMessage, startedEvent, path }) {
  const [errors, setErrors] = useState({})
  const formRef = useRef(null)
  const change = (field, value) => {
    // "Form started": the visitor typed in THIS form (switching tabs or opening the panel is not starting it). Fired once per page load.
    roadmapTrackOnce(`${path}:start`, startedEvent, { conversion_path: path })
    set(field, value)
    setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e))
  }
  const check = () => {
    const errs = validateLead(values, { withMessage })
    setErrors(errs)
    const first = ORDER.find((k) => errs[k])
    if (first) {
      roadmapTrack('roadmap_form_error', { conversion_path: path, error_type: 'validation' })
      window.requestAnimationFrame(() => {
        const el = formRef.current?.querySelector(`[data-field="${first}"]`)
        el?.focus()
        if (el) scrollToElement(el, { block: 'center' })
      })
      return false
    }
    return true
  }
  const applyServerFields = (fields) => {
    const errs = { ...validateLead(values, { withMessage }) }
    for (const f of fields.filter((x) => ORDER.includes(x))) errs[f] = errs[f] || 'invalid'
    setErrors(errs)
  }
  const msg = (copy, field) => (errors[field] ? fieldError(copy, field, errors[field]) : undefined)
  return { errors, formRef, change, check, msg, applyServerFields }
}

const errorKind = (kind) => (kind === 'network' ? 'network' : kind === 'rate_limited' ? 'rateLimited' : 'unavailable')

/* ───────────── Option A: details → calendar → booked ───────────── */
function BookingFlow({ copy, locale, values, set, honeypot, setHoneypot, headingRef, ctaLocationRef }) {
  const [stage, setStage] = useState('form') // form | failed | calendar
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState('unavailable')
  const [leadCaptured, setLeadCaptured] = useState(false)
  const leadIdRef = useRef('')
  const submittedRef = useRef(null) // the values last sent, to give edited details a new lead id
  const inflight = useRef(false)
  const failedHeadingRef = useRef(null)
  const form = useLeadForm({ values, set, withMessage: false, startedEvent: 'roadmap_form_started', path: 'booking' })
  const fields = { name: values.name, email: values.email, website: values.website }

  const send = async () => {
    if (inflight.current) return
    inflight.current = true
    setSubmitting(true)
    const same = submittedRef.current && ['name', 'email', 'website'].every((k) => submittedRef.current[k] === fields[k])
    if (!leadIdRef.current || !same) leadIdRef.current = newLeadId()
    submittedRef.current = { ...fields }
    try {
      const r = await submitRoadmapLead({ kind: 'booking_request', locale, leadId: leadIdRef.current, fields, honeypot, ctaLocation: ctaLocationRef.current })
      const accepted = r.delivered || r.dryRun
      setLeadCaptured(accepted)
      // Captured lead: fired only after the server confirmed delivery of the owner email, once per lead id.
      if (accepted) roadmapTrackOnce(`booking:lead:${leadIdRef.current}`, 'roadmap_booking_request_success', { conversion_path: 'booking', cta_location: ctaLocationRef.current })
      setStage('calendar')
    } catch (err) {
      if (err?.kind === 'invalid') {
        form.applyServerFields(err.fields || [])
        roadmapTrack('roadmap_form_error', { conversion_path: 'booking', error_type: 'invalid' })
      } else {
        setFailure(errorKind(err?.kind))
        setStage('failed')
        roadmapTrack('roadmap_form_error', { conversion_path: 'booking', error_type: err?.kind || 'unavailable' })
        window.requestAnimationFrame(() => failedHeadingRef.current?.focus())
      }
    } finally {
      inflight.current = false
      setSubmitting(false)
    }
  }

  const onSubmit = (e) => {
    e.preventDefault()
    if (form.check()) send()
  }

  if (stage === 'calendar') {
    return (
      <RoadmapCalendar
        copy={copy}
        locale={locale}
        leadId={leadIdRef.current}
        leadCaptured={leadCaptured}
        fields={fields}
        ctaLocationRef={ctaLocationRef}
        headingRef={headingRef}
        onEdit={() => setStage('form')}
      />
    )
  }

  if (stage === 'failed') {
    return (
      <div className="py-2">
        <h3 ref={failedHeadingRef} tabIndex={-1} className="font-display text-xl font-bold leading-snug text-ink outline-none sm:text-2xl">{copy.booking.captureFailedTitle}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">{copy.booking.captureFailedBody}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-subtle">{copy.errors[failure]}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button type="button" className={primaryBtn} onClick={() => { setLeadCaptured(false); setStage('calendar') }}>{copy.booking.continueAnyway}</button>
          <button type="button" disabled={submitting} onClick={send} className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full border border-hairline-strong px-6 py-3 text-[15px] font-semibold text-ink transition-colors hover:border-lime/50 hover:text-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime disabled:opacity-60">
            {submitting ? copy.booking.submitting : copy.booking.retry}
          </button>
        </div>
        <EmailLine copy={copy} prefix={copy.message.emailAlt} location="booking_failure" />
      </div>
    )
  }

  return (
    <form ref={form.formRef} onSubmit={onSubmit} noValidate aria-busy={submitting} className="relative" aria-labelledby={`${locale}-booking-heading`}>
      <h3 id={`${locale}-booking-heading`} ref={headingRef} tabIndex={-1} className={`font-display text-xl font-bold text-ink outline-none sm:text-2xl ${locale === 'ar' ? 'leading-[1.4]' : 'leading-snug tracking-display'}`}>{copy.booking.heading}</h3>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{copy.booking.microcopy}</p>
      <div className="mt-6 space-y-5">
        <Field form="booking" name="name" copy={copy} required error={form.msg(copy, 'name')} value={values.name} onChange={form.change} readOnly={submitting} autoComplete="name" />
        <Field form="booking" name="email" copy={copy} required error={form.msg(copy, 'email')} value={values.email} onChange={form.change} readOnly={submitting} autoComplete="email" type="email" inputMode="email" ltr />
        <Field form="booking" name="website" copy={copy} error={form.msg(copy, 'website')} value={values.website} onChange={form.change} readOnly={submitting} autoComplete="url" inputMode="url" ltr />
      </div>
      <Honeypot label={copy.fields.honeypot} value={honeypot} onChange={setHoneypot} />
      <button type="submit" disabled={submitting} className={`${primaryBtn} mt-6 w-full`}>
        {submitting ? <><Spinner />{copy.booking.submitting}</> : copy.booking.submit}
      </button>
      <p className="sr-only" role="status" aria-live="polite">{submitting ? copy.booking.submitting : ''}</p>
      <div className="mt-4"><PrivacyNote copy={copy} locale={locale} /></div>
    </form>
  )
}

/* ───────────── Option B: message ───────────── */
function MessageFlow({ copy, locale, values, set, honeypot, setHoneypot, headingRef, ctaLocationRef }) {
  const [status, setStatus] = useState('idle') // idle | submitting | sent
  const [failure, setFailure] = useState(null)
  const inflight = useRef(false)
  const idRef = useRef('')
  const sentRef = useRef(null)
  const successRef = useRef(null)
  const form = useLeadForm({ values, set, withMessage: true, startedEvent: 'roadmap_message_form_started', path: 'message' })
  const submitting = status === 'submitting'

  useEffect(() => {
    if (status === 'sent') successRef.current?.focus()
  }, [status])

  const onSubmit = async (e) => {
    e.preventDefault()
    if (inflight.current || !form.check()) return
    inflight.current = true
    setFailure(null)
    setStatus('submitting')
    const fields = { name: values.name, email: values.email, website: values.website, message: values.message }
    // A retry of the SAME message keeps its id (Resend never sends it twice); an edited message is a new one.
    const same = sentRef.current && Object.keys(fields).every((k) => sentRef.current[k] === fields[k])
    if (!idRef.current || !same) idRef.current = newLeadId()
    sentRef.current = fields
    try {
      const r = await submitRoadmapLead({ kind: 'inquiry', locale, leadId: idRef.current, fields, honeypot, ctaLocation: ctaLocationRef.current })
      setStatus('sent')
      if (r.delivered || r.dryRun) roadmapTrackOnce(`message:${idRef.current}`, 'roadmap_message_success', { conversion_path: 'message', cta_location: ctaLocationRef.current })
    } catch (err) {
      setStatus('idle')
      if (err?.kind === 'invalid') {
        form.applyServerFields(err.fields || [])
        roadmapTrack('roadmap_form_error', { conversion_path: 'message', error_type: 'invalid' })
      } else {
        setFailure(errorKind(err?.kind))
        roadmapTrack('roadmap_form_error', { conversion_path: 'message', error_type: err?.kind || 'unavailable' })
      }
    } finally {
      inflight.current = false
    }
  }

  if (status === 'sent') {
    return (
      <div className="py-6 text-center" role="status">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-lime/40 bg-lime/10 text-lime">
          <svg viewBox="0 0 16 16" className="h-6 w-6" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <h3 ref={successRef} tabIndex={-1} className={`mt-5 font-display text-2xl font-bold text-ink outline-none ${locale === 'ar' ? 'leading-[1.4]' : 'leading-tight tracking-display'}`}>{copy.message.successHeading}</h3>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-muted">{copy.message.successBody}</p>
      </div>
    )
  }

  return (
    <form ref={form.formRef} onSubmit={onSubmit} noValidate aria-busy={submitting} className="relative" aria-labelledby={`${locale}-message-heading`}>
      <h3 id={`${locale}-message-heading`} ref={headingRef} tabIndex={-1} className={`font-display text-xl font-bold text-ink outline-none sm:text-2xl ${locale === 'ar' ? 'leading-[1.4]' : 'leading-snug tracking-display'}`}>{copy.message.heading}</h3>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-muted">{copy.message.intro}</p>
      <div className="mt-6 space-y-5">
        <Field form="message" name="name" copy={copy} required error={form.msg(copy, 'name')} value={values.name} onChange={form.change} readOnly={submitting} autoComplete="name" />
        <Field form="message" name="email" copy={copy} required error={form.msg(copy, 'email')} value={values.email} onChange={form.change} readOnly={submitting} autoComplete="email" type="email" inputMode="email" ltr />
        <Field form="message" name="website" copy={copy} error={form.msg(copy, 'website')} value={values.website} onChange={form.change} readOnly={submitting} autoComplete="url" inputMode="url" ltr />
        <Field form="message" name="message" copy={copy} required error={form.msg(copy, 'message')} value={values.message} onChange={form.change} readOnly={submitting} multiline />
      </div>
      <Honeypot label={copy.fields.honeypot} value={honeypot} onChange={setHoneypot} />
      {failure && <div className="mt-5"><Alert>{copy.errors[failure]}</Alert></div>}
      <button type="submit" disabled={submitting} className={`${primaryBtn} mt-6 w-full`}>
        {submitting ? <><Spinner />{copy.message.submitting}</> : failure ? copy.booking.retry : copy.message.submit}
      </button>
      <p className="sr-only" role="status" aria-live="polite">{submitting ? copy.message.submitting : ''}</p>
      <div className="mt-4 space-y-2">
        <PrivacyNote copy={copy} locale={locale} />
        <EmailLine copy={copy} prefix={copy.message.emailAlt} location="message_form" />
      </div>
    </form>
  )
}
