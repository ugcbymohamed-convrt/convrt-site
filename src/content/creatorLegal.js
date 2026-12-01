/* Creator Portfolio Agreement + Creator Privacy Notice.

   APPROVED by the owner on 17 Nov 2026 (LEGAL_STATUS.approved === true): the 17 statements in OWNER_APPROVAL_ITEMS were approved as written
   (A3, the Vercel region sentence, was changed to Frankfurt on 17 Nov 2026 after the Production Setup check and the end-to-end
   test both reported the functions running in fra1). To withdraw approval, set LEGAL_STATUS.approved to false: Production then refuses invitations and
   submissions again and the draft banner/strip return.

   Visible text vs internal tracking
   • Creators never see a version number. Internally every document has a REVISION id (AGREEMENT_REVISION /
     PRIVACY_REVISION). Each submission stores the revision it accepted, the EXACT accepted text (personalised with the
     creator's name and the three covered videos), its SHA-256, and the structured document the PDF is drawn from.
     Old signed records are never rewritten: change the wording and the revision id together, and only NEW submissions
     use the new text.
   • Wording changes need the owner's approval again: update OWNER_APPROVAL_ITEMS (a test keeps it tied to the text) and
     docs/creator-final-documents.md. */

import { OPERATOR } from './operator.js'
import { CONTACT_EMAIL } from '../config.js'

export const LEGAL_STATUS = {
  approved: true,
  approvedOn: '2026-11-17',
  note: 'Some legal and privacy details are still being confirmed by CONVRT Studio.', // shown only while approved is false
}

/* Internal revision ids (never rendered to creators). Bump when the wording changes. */
export const AGREEMENT_REVISION = 'agreement-2026-12-r3'
export const PRIVACY_REVISION = 'privacy-2026-12-r6'
// Names the rest of the code already uses for "the revision a creator accepted".
export const AGREEMENT_VERSION = AGREEMENT_REVISION
export const PRIVACY_VERSION = PRIVACY_REVISION

/* CONVRT's legal contracting identity, taken from the owner's own reference agreement and instructions
   (confirmed by the owner on 17 Nov 2026). `taxId` is the NIF
   the owner asked to have printed beside the CONVRT signature. */
export const LEGAL_ENTITY = { name: OPERATOR.name, taxId: OPERATOR.taxId, confirmed: true }

/* Owner instruction (16 Nov 2026): CONVRT's side of every agreement arrives pre-filled: the legal name and NIF, a typed
   signature identical to the name, and the date (the acceptance date recorded by the server). This is a standing
   authorisation by the owner, recorded inside each agreement's accepted text; set to false to leave CONVRT's side blank. */
export const CONVRT_PRESIGN = true

/* Contact address for the privacy notice (supplied by the owner, 16 Nov 2026). */
export const CONVRT_ADDRESS = OPERATOR.address

export const CONTRACTING_PARTY = {
  tradeName: 'CONVRT Studio',
  website: 'www.convrt.studio',
  contactEmail: CONTACT_EMAIL,
}

export const OWNER_FLAG = '[OWNER TO CONFIRM'

/* What is still open before real creators may see these documents (shown to the owner in the review page). */
/* Everything that is not a sentence in the documents but must happen before real creators sign. Shown to the owner in the review page. */
export const OWNER_REVIEW_BLOCKERS = [
  'Vercel stays on the Hobby plan (your decision): Vercel’s terms limit Hobby to non-commercial use and its DPA covers Pro/Enterprise, so no Vercel agreement is claimed (A2, A6). Do keep Team Settings → Data Preferences on AI training **opted out**.',
  'Read "Where the server functions run" in the Setup check after a deploy. The notice says Frankfurt (A3): it must still read fra1.',
  'Fiverr permits directing creators to this external onboarding page (their policy pages could not be read automatically).',
  'Production settings are added and the Upstash database is connected to Production (docs/creator-production-runbook.md).',
  'You approve every statement below (and the final documents), then LEGAL_STATUS.approved is set to true.',
]

/* Every factual, legal or policy statement that rests on YOU (or on a provider document) and needs your approval. `match` is an exact
   fragment of the text it refers to: a test fails if the text and this list ever drift apart. The annotated full text is
   docs/creator-final-documents.md. kind: factual | legal | policy | commitment. */
export const OWNER_APPROVAL_ITEMS = [
  { id: 'A1', where: 'privacy', kind: 'factual', match: 'legal contracting name: Mohamed Doukkali Azizi, NIF Y6755743J', statement: 'CONVRT Studio’s legal contracting name, NIF and the address Calle Gibraltar Español 9, 04007 Almería, Spain.', evidence: 'Supplied by you (reference agreement and message).', needs: 'Confirm they are exactly how you want to contract and be contacted.' },
  { id: 'A2', where: 'privacy', kind: 'factual', match: 'We have data-processing agreements with Cloudflare, Upstash and Resend.', statement: 'Data-processing agreements exist with Cloudflare, Upstash and Resend. The notice does NOT claim one with Vercel.', evidence: 'Cloudflare (Self-Serve §6.1), Upstash and Resend incorporate theirs automatically. Vercel’s DPA covers Pro/Enterprise only and the team stays on Hobby by your decision.', needs: 'Nothing, as long as the sentence names only these three. Staying on Hobby is your decision (Hobby is non-commercial under Vercel’s terms).' },
  { id: 'A3', where: 'privacy', kind: 'factual', match: 'currently on servers in Frankfurt, Germany', statement: 'Where Vercel runs the submission service.', evidence: 'Production Setup check and end-to-end test (17 Nov 2026): functions run in fra1; vercel.json sets fra1.', needs: 'Nothing, unless the region changes.' },
  { id: 'A4', where: 'privacy', kind: 'factual', match: 'It is hosted in Frankfurt, Germany.', statement: 'The Upstash database is in Frankfurt.', evidence: 'You confirmed it in the Upstash console.', needs: 'Nothing, unless it changes.' },
  { id: 'A5', where: 'privacy', kind: 'legal', match: 'We rely on: steps taken at your request', statement: 'The legal bases for processing (pre-contract steps, consent, legitimate interests, legal obligation).', evidence: 'Accepted as written by you; not verified by a lawyer.', needs: 'Your decision to publish them as written.' },
  { id: 'A6', where: 'privacy', kind: 'legal', match: "we rely on the safeguards in their data-processing agreements", statement: 'US transfers by Cloudflare, Upstash and Resend rest on their SCCs and/or the EU-US Data Privacy Framework. NO safeguard is stated for Vercel.', evidence: 'Their DPAs (Cloudflare: DPF + SCC fallback; Resend: SCCs + DPF; Upstash: DPF/SCCs). Vercel has no agreement for Hobby, so nothing is claimed for it; Vercel is a US company that hosts the site and runs the submission service.', needs: 'Your acceptance of that gap for Vercel; a lawyer could say whether it matters (optional).' },
  { id: 'A7', where: 'privacy', kind: 'factual', match: 'We cannot restrict Cloudflare Stream to a single region', statement: 'Stream cannot be region-locked, and Resend stores its data in the US.', evidence: 'Cloudflare data-localization compatibility table; Resend GDPR page.', needs: 'Nothing, unless a provider changes.' },
  { id: 'A8', where: 'privacy', kind: 'policy', match: '90 days after the decision', statement: 'Rejected submissions’ media is deleted after 90 days; never-submitted uploads 14 days after the invitation expires; withdrawn media promptly.', evidence: 'Implemented and tested in the daily clean-up.', needs: 'Your policy decision (already made).' },
  { id: 'A9', where: 'privacy', kind: 'policy', match: 'for six years after a submission is rejected or withdrawn', statement: 'Signed agreement and consent records are kept six years after rejection/withdrawal.', evidence: 'Your proposal; implemented. Not claimed to be a legal requirement.', needs: 'Your decision; legal confirmation optional.' },
  { id: 'A10', where: 'privacy', kind: 'factual', match: 'Upstash and Cloudflare do not publish a fixed period', statement: 'Provider backups: Upstash snapshots, Resend logs 30 days, Upstash/Cloudflare periods unpublished.', evidence: 'Upstash compliance page and DPA §11.1; Resend docs (single page); absence of a published period in the documents reviewed.', needs: 'Nothing; deletion from provider backups is stated as not immediate.' },
  { id: 'A11', where: 'privacy', kind: 'factual', match: 'CONVRT Studio does not request automatic captions', statement: 'CONVRT Studio never requests captions, transcription or AI analysis of videos.', evidence: 'The code only creates uploads, reads/deletes videos, mints tokens and requests MP4 downloads.', needs: 'Optional: confirm no AI/caption feature is on in your Cloudflare account.' },
  { id: 'A12', where: 'privacy', kind: 'commitment', match: 'without undue delay and stop using them', statement: 'You will remove approved material from display and stop using it without undue delay after a removal request.', evidence: 'Admin “Record a removal request” deletes the files at once.', needs: 'You commit to act on requests promptly.' },
  { id: 'G1', where: 'agreement', kind: 'legal', match: 'Signed for CONVRT Studio', statement: 'CONVRT Studio’s side is pre-signed (legal name, NIF, typed signature, acceptance date) on every agreement.', evidence: 'Your instruction of 16 Nov 2026.', needs: 'Your standing authorisation; can be switched off (CONVRT_PRESIGN).' },
  { id: 'G2', where: 'agreement', kind: 'factual', match: '$25 showcase incentive is paid through Fiverr', statement: 'The agreed showcase incentive is $25, paid through Fiverr.', evidence: 'Your brief.', needs: 'Confirm the amount and the arrangement.' },
  { id: 'G3', where: 'agreement', kind: 'legal', match: 'subject to applicable data-processing arrangements', statement: 'Technical providers process files under data-processing arrangements.', evidence: 'See A2.', needs: 'Same as A2.' },
  { id: 'G4', where: 'agreement', kind: 'commitment', match: 'without giving a reason or incurring a penalty', statement: 'Creators can request removal at any time without penalty or repaying the incentive.', evidence: 'Your brief.', needs: 'You commit to honour it.' },
  { id: 'G5', where: 'agreement', kind: 'commitment', match: 'No material creative alterations are permitted', statement: 'No material edits, and no AI training, cloning, avatars, deepfakes, paid ads, reposting or resale.', evidence: 'Your brief; the code makes no such use.', needs: 'You commit to honour it.' },
]

/* ───────────────────────── Creator Portfolio Agreement ───────────────────────── */

export const AGREEMENT_TITLE = 'Creator Portfolio Agreement'
export const AGREEMENT_SUBTITLE = 'Limited website display permission | Independent freelance creator'

export const AGREEMENT_SECTIONS = [
  {
    n: '01',
    heading: 'Purpose and permitted use',
    paragraphs: [
      'The Creator grants CONVRT Studio a limited, non-exclusive and revocable permission to display the three approved edited portfolio videos, together with any separately approved public display name or profile image, solely as examples of the Creator’s work on www.convrt.studio.',
      'CONVRT Studio may host, encode, compress, resize and generate thumbnails only as necessary for this website display. No material creative alterations are permitted without the Creator’s prior written approval.',
    ],
  },
  {
    n: '02',
    heading: 'Ownership and permissions',
    paragraphs: [
      'The Creator retains all rights they hold in their submitted work, image, voice and likeness. No copyright or ownership is transferred.',
      'The Creator confirms that they have the necessary rights and any required third-party permissions for the agreed website display.',
      'CONVRT Studio will identify the work as independent freelance creator portfolio examples and will not falsely present previously created work as productions commissioned or produced by CONVRT Studio.',
    ],
  },
  {
    n: '03',
    heading: 'Prohibited uses',
    paragraphs: [
      'CONVRT Studio will not use the submitted materials for AI or machine-learning training, face or voice cloning, digital avatars, synthetic replicas, deepfakes, paid advertising, social media reposting, resale, redistribution or any additional commercial purpose beyond the agreed website showcase.',
      'CONVRT Studio will not materially alter the Creator’s image, voice, likeness, performance or message without prior written approval.',
      'Authorized technical providers may process the files only as necessary to deliver the agreed hosting and display services, subject to applicable data-processing arrangements.',
      'Any other use requires the Creator’s separate prior written permission.',
    ],
  },
  {
    n: '04',
    heading: 'Removal and withdrawal',
    paragraphs: [
      `The Creator may request removal of any or all submitted materials at any time, without giving a reason or incurring a penalty, through Fiverr or by contacting ${CONTACT_EMAIL}.`,
      'CONVRT Studio will promptly remove the relevant content from public display, discontinue further authorized use, and handle stored media copies according to the applicable privacy notice and legal obligations.',
      'Withdrawal does not require repayment of the agreed showcase incentive.',
    ],
  },
  {
    n: '05',
    heading: 'Compensation and future work',
    paragraphs: [
      'The agreed $25 showcase incentive is paid through Fiverr.',
      'For Fiverr-originated collaborations, future communication, orders, payments and agreed bonuses with CONVRT Studio remain on Fiverr.',
      'This agreement creates no exclusivity, employment relationship or obligation to accept future projects. The Creator may freely accept or decline each opportunity.',
      'Future projects, deliverables and commercial usage rights require separate agreement.',
    ],
  },
]

export const AGREEMENT_ACCEPTANCE =
  'Both parties acknowledge the terms of this limited website-display permission. The agreement applies only to the specific portfolio materials identified in the signed submission record.'

/* Shown before a creator is known (the standalone agreement page). */
export const GENERIC_CREATOR = 'the independent freelance creator named in the signed submission record'

/* "16 November 2026" in UTC: the same wording in the online agreement, the stored text and the PDF. */
export const longDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/* Builds the agreement for ONE creator. Everything the creator accepts is in this object: the same object drives the
   online agreement, the stored acceptance record and the signed PDF.
   @param {{ creatorName?: string, materials?: { slot: number, label: string }[] }} input */
export function buildAgreementDocument({ creatorName, materials = [], signedAt = null } = {}) {
  const creator = String(creatorName || '').trim()
  return {
    title: AGREEMENT_TITLE,
    subtitle: AGREEMENT_SUBTITLE,
    contractingName: LEGAL_ENTITY.name,
    creatorName: creator || null,
    parties: `CONVRT Studio (legal contracting name: ${LEGAL_ENTITY.name}) and ${creator || GENERIC_CREATOR} (the “Creator”).`,
    sections: AGREEMENT_SECTIONS,
    materials: materials.map((m) => ({ slot: m.slot, label: String(m.label) })),
    acceptance: AGREEMENT_ACCEPTANCE,
    // CONVRT's pre-filled side (see CONVRT_PRESIGN). `signedAt` is the server acceptance time once known.
    convrt: CONVRT_PRESIGN ? { name: LEGAL_ENTITY.name, taxId: LEGAL_ENTITY.taxId, signature: LEGAL_ENTITY.name, signedAt } : null,
  }
}

/* Deterministic plain text of an agreement document: this is what is stored as "the exact text accepted" and hashed. */
export function agreementDocumentText(doc) {
  const out = [doc.title, doc.subtitle, '', `Parties: ${doc.parties}`, '']
  for (const s of doc.sections) {
    out.push(`${s.n} ${s.heading}`)
    for (const p of s.paragraphs) out.push(p)
    out.push('')
  }
  if (doc.materials?.length) {
    out.push('Covered videos')
    for (const m of doc.materials) out.push(`Video ${m.slot}: ${m.label}`)
    out.push('')
  }
  out.push(`Acceptance: ${doc.acceptance}`)
  if (doc.convrt) {
    out.push(`Signed for CONVRT Studio: ${doc.convrt.name} (NIF ${doc.convrt.taxId}), signature: ${doc.convrt.signature}${doc.convrt.signedAt ? `, ${longDate(doc.convrt.signedAt)}` : ''}`)
  }
  return out.join('\n').trim() + '\n'
}

/* ───────────────────────── Creator Privacy Notice ───────────────────────── */

export const PRIVACY_TITLE = 'Creator Privacy Notice'

/* The open points in the notice. Each appears in the text as "[OWNER TO CONFIRM: <item>]" (kept verbatim in the stored
   text) and is rendered to creators as a small "To be confirmed" tag. Every item has a row in
   docs/creator-privacy-launch-checklist.md (a test enforces it): none may be deleted until the owner has decided it. */
export const PRIVACY_TBC_ITEMS = []
const tbc = (item) => `${OWNER_FLAG}: ${item}]`

export const PRIVACY = {
  title: PRIVACY_TITLE,
  intro: 'This notice explains how CONVRT Studio handles the information you give us when you submit a creator portfolio.',
  sections: [
    {
      id: 'protect',
      heading: 'How we protect your content',
      panel: true,
      paragraphs: [
        'Your portfolio materials remain yours.',
        'CONVRT Studio collects your videos, profile image and professional information only to review your submission, document your permission and display approved portfolio examples on our website.',
        'We will not use your submitted videos, images, voice or likeness for:',
      ],
      bullets: [
        'AI or machine-learning training.',
        'Face or voice cloning.',
        'Synthetic voices or digital avatars.',
        'Deepfakes or identity replication.',
        'Paid advertising or promotional campaigns outside the agreed website showcase.',
        'Redistribution, resale or unauthorized sublicensing.',
        'Social media reposting without separate permission.',
        'Material alterations to your appearance, voice, performance or creative work without your prior written approval.',
      ],
      prohibit: true,
      after: [
        'We may make technical adjustments needed to host and display approved content securely, such as encoding, compression, resizing and thumbnail generation. These do not authorize us to materially change your performance or identity.',
        'Any additional use requires your separate prior written agreement.',
      ],
    },
    {
      id: 'removal',
      heading: 'You can request removal at any time',
      panel: true,
      paragraphs: [
        'Ask us to remove any approved video, image or profile information from CONVRT Studio’s website whenever you like, without giving a reason. Contact us through Fiverr or at ' + CONTACT_EMAIL + '.',
        'We will remove the materials from public display without undue delay and stop using them for the agreed showcase. Stored copies and necessary legal records are handled as described under “How long we keep it”.',
        'Removing your materials never results in a penalty or repayment of the showcase incentive.',
      ],
    },
    {
      id: 'controller',
      heading: 'Who is responsible for your information',
      paragraphs: [
        `CONVRT Studio (legal contracting name: ${LEGAL_ENTITY.name}, NIF ${LEGAL_ENTITY.taxId}), www.convrt.studio, decides how and why your information is used. Address: ${CONVRT_ADDRESS}.`,
      ],
    },
    {
      id: 'collected',
      heading: 'What we collect',
      bullets: [
        'Your full legal name (used for the agreement) and the public display name you choose.',
        'Your Fiverr profile link, the languages you work in and your specializations.',
        'The three portfolio videos you upload, which may show your image and voice, and an optional profile photo.',
        'Your typed electronic signature and a record of your acceptance: the statements you ticked, the exact agreement and privacy notice text you accepted, the covered videos, the date and time recorded by our server and your submission reference.',
        'Necessary security information: short-lived counters that limit abuse, derived from a one-way hash of your IP address and deleted automatically after a short window.',
      ],
      after: [
        'Your legal name, signature and private agreement details are not published on your public portfolio. Only approved public-facing details and materials may be displayed: your public display name, approved videos and, if approved, your profile image.',
        'If you come through Fiverr we do not ask for your email address or phone number: communication and commercial transactions stay on Fiverr. We use no analytics or advertising trackers on the onboarding page, and we will not add you to any marketing email list without a separate lawful basis and any permission the law requires.',
      ],
    },
    {
      id: 'why',
      heading: 'Why we use it',
      bullets: [
        'To review your submission and record the permissions you give us.',
        'To run our relationship with you as part of our freelance creator network.',
        'To display your approved portfolio materials and public profile details on our website.',
        'To keep the process secure, prevent abuse and meet legal obligations.',
      ],
    },
    {
      id: 'bases',
      heading: 'Legal bases',
      paragraphs: [
        'We rely on: steps taken at your request before a possible collaboration; your consent to display your videos, image, voice and public profile (you can withdraw it at any time); our legitimate interests in running the network securely and keeping records of permissions; and legal obligations.',
      ],
    },
    {
      id: 'providers',
      heading: 'Who handles your information for us',
      paragraphs: ['These services help us run the onboarding page and process your information only to provide that service to us:'],
      bullets: [
        'Cloudflare Stream hosts, encodes and plays back your videos. Videos are private: playback needs a short-lived signed link until they are reviewed.',
        'Vercel hosts the website and runs the submission service, currently on servers in Frankfurt, Germany.',
        'Upstash (a Redis database, through the Vercel integration) stores submission records and profile photos. It is hosted in Frankfurt, Germany.',
        'Resend emails CONVRT Studio a notification with your display name, languages, specializations and submission reference. It contains no videos and not your legal name.',
        'Fiverr is where orders, payments and communication stay for creators introduced through Fiverr.',
      ],
      after: [
        'CONVRT Studio does not request automatic captions, transcription or any other AI analysis of your videos. We have data-processing agreements with Cloudflare, Upstash and Resend.',
      ],
    },
    {
      id: 'retention',
      heading: 'How long we keep it',
      bullets: [
        'Approved portfolio materials stay only while your display permission is active. If you withdraw it, we remove them from public display promptly and delete the stored files without undue delay, subject to any legal obligation.',
        'If your submission is rejected, we delete its videos and photo 90 days after the decision.',
        'Uploads you started but never submitted are deleted 14 days after your invitation expires.',
        'Your signed agreement and consent record never includes your media files, is kept private and is never published. We keep it while your portfolio is approved and for six years after a submission is rejected or withdrawn, so we can evidence what you agreed.',
        "Copies held in our providers' backups and logs are removed when those expire: for example, Upstash keeps disaster-recovery snapshots and deletes them on its backup schedule, and Resend keeps the notification emails described above in its logs for up to 30 days according to its documentation. Upstash and Cloudflare do not publish a fixed period for such copies in the documentation we reviewed. We cannot delete from provider backups ourselves, so deletion there is not immediate.",
      ],
    },
    {
      id: 'transfers',
      heading: 'International transfers',
      paragraphs: [
        "Some of these providers process information outside your country. Resend stores its data in the United States. We cannot restrict Cloudflare Stream to a single region, so videos may be processed outside Europe even though our database is in Frankfurt. When Cloudflare, Upstash or Resend process information outside the European Economic Area, we rely on the safeguards in their data-processing agreements: the EU Standard Contractual Clauses and/or the EU-US Data Privacy Framework. You can ask us for details.",
      ],
    },
    {
      id: 'rights',
      heading: 'Your rights',
      paragraphs: [
        'Depending on where you live, you may have the right to access your information, correct it, have it deleted, restrict or object to its use, receive a copy, withdraw your consent at any time, and complain to your data protection authority.',
      ],
    },
    {
      id: 'contact',
      heading: 'Contact',
      paragraphs: [`For anything about your information, email ${CONTACT_EMAIL} or message us on Fiverr.`],
    },
  ],
}

/* Deterministic plain text of the privacy notice (stored and hashed with each acceptance). */
export function privacyText(doc = PRIVACY) {
  const out = [doc.title, '']
  if (doc.intro) out.push(doc.intro, '')
  for (const s of doc.sections) {
    out.push(s.heading.toUpperCase())
    for (const p of s.paragraphs || []) out.push(p)
    for (const b of s.bullets || []) out.push(`- ${b}`)
    for (const p of s.after || []) out.push(p)
    out.push('')
  }
  return out.join('\n').trim() + '\n'
}

/* The text of the generic (not yet personalised) agreement, for the standalone agreement page and tests. */
export const agreementText = () => agreementDocumentText(buildAgreementDocument())
