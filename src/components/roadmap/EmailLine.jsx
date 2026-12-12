import { CONTACT_EMAIL } from '../../config.js'
import { roadmapTrack } from '../../lib/roadmapTracking.js'

/* The discreet direct-email alternative (existing public business address). Clicks are tracked separately; nothing about the visitor is sent. */
export default function EmailLine({ copy, prefix, location }) {
  return (
    <p className="text-sm leading-relaxed text-ink-subtle">
      {prefix}{' '}
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        dir="ltr"
        onClick={() => roadmapTrack('roadmap_email_click', { cta_location: location })}
        className="text-ink-muted underline underline-offset-4 hover:text-lime"
      >{CONTACT_EMAIL}</a>
    </p>
  )
}
