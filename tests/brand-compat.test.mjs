// Run with: node --test tests/brand-compat.test.mjs
// BACKWARD COMPATIBILITY OF THE BRAND STANDARDISATION (owner decisions 2026-12-01):
//   • old blog heading fragments (#what-does-convrt-charge-…) still resolve after the heading started to say "CONVRT Studio"
//   • consent wording versions v1 / v2 are immutable and still accepted; v3 is the current one
//   • stored creator acceptances keep their own text (the server writes the accepted text with the record) and the current revision ids moved on
//   • the "Made to convrt." slogan and the visual wordmarks are legitimate exceptions of the brand check
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { parseMarkdown, slugifyHeading, legacyHeadingIds } from '../src/lib/blog/markdown.js'
import { MARKETING_CONSENT_VERSIONS, CURRENT_MARKETING_CONSENT_VERSION, isKnownConsentVersion, marketingConsentText } from '../src/content/marketingConsent.js'
import { readConsent } from '../api/_lib/marketing.js'
import { AGREEMENT_REVISION, PRIVACY_REVISION } from '../src/content/creatorLegal.js'
import { incorrectReferences, NOT_SCANNED_ASSETS } from '../scripts/brand-check.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex')

// ── old blog anchors ────────────────────────────────────────────────────────────────────────
test('legacy anchors: a heading that names CONVRT Studio also exposes the id it had with the short name', () => {
  const { blocks, toc } = parseMarkdown('## What does CONVRT Studio charge for UGC ad production?\n\nBody.\n')
  const h = blocks.find((b) => b.type === 'heading')
  assert.equal(h.id, 'what-does-convrt-studio-charge-for-ugc-ad-production')
  assert.deepEqual(h.legacyIds, ['what-does-convrt-charge-for-ugc-ad-production'])
  assert.deepEqual(toc.map((t) => t.id), [h.id], 'the table of contents links to the current id only')
})

test('legacy anchors: headings without the brand, and a clash with an existing id, produce no alias', () => {
  assert.deepEqual(legacyHeadingIds('How much does UGC cost?'), [])
  assert.deepEqual(legacyHeadingIds('Why CONVRT Studio?', new Set(['why-convrt'])), [])
  assert.equal(slugifyHeading('Why CONVRT Studio?'), 'why-convrt-studio')
})

test('legacy anchors: every real article that names the brand in a heading keeps its old id, and aliases never collide with a live id', () => {
  const dir = path.join(ROOT, 'src/content/blog')
  const files = [dir, ...['es', 'fr', 'ar'].map((l) => path.join(dir, l))].flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => path.join(d, f)))
  let aliased = 0
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8').replace(/^---[\s\S]*?\n---\n/, '')
    const { blocks } = parseMarkdown(raw)
    const live = new Set(blocks.filter((b) => b.type === 'heading').map((b) => b.id))
    for (const b of blocks.filter((x) => x.type === 'heading' && x.legacyIds.length)) {
      aliased += 1
      for (const old of b.legacyIds) assert.ok(!live.has(old), `${path.basename(f)}: alias ${old} must not be a live id`)
    }
  }
  assert.ok(aliased >= 1, 'at least the pricing guide carries an alias')
})

// ── consent history ─────────────────────────────────────────────────────────────────────────
test('consent history: v1 and v2 are byte-for-byte the wording earlier visitors saw; v3 is current', () => {
  assert.equal(MARKETING_CONSENT_VERSIONS.v1.text, 'Also send me occasional creative tips and offers from CONVRT. (Optional)')
  assert.equal(MARKETING_CONSENT_VERSIONS.v2.text, 'Also email me occasional creative tips and offers from CONVRT. You can unsubscribe at any time. (Optional)')
  assert.equal(sha(MARKETING_CONSENT_VERSIONS.v2.text), sha('Also email me occasional creative tips and offers from CONVRT. You can unsubscribe at any time. (Optional)'))
  assert.equal(CURRENT_MARKETING_CONSENT_VERSION, 'v3')
  assert.equal(marketingConsentText(), 'Also email me occasional creative tips and offers from CONVRT Studio. You can unsubscribe at any time. (Optional)')
  assert.equal(marketingConsentText('v2'), MARKETING_CONSENT_VERSIONS.v2.text, 'older versions stay resolvable')
})

test('consent history: a page cached before the release (v1 / v2) is still recorded under the version the visitor saw; unknown versions are not', () => {
  for (const v of ['v1', 'v2', 'v3']) {
    assert.ok(isKnownConsentVersion(v), v)
    const c = readConsent({ marketingConsent: true, marketingConsentVersion: v }, 'free-hooks-saas', { now: () => new Date('2026-12-02T10:00:00Z') })
    assert.equal(c.granted, true, v)
    assert.equal(c.version, v, 'the record names the wording version the visitor actually saw')
    assert.equal(c.at, '2026-12-02T10:00:00.000Z')
  }
  assert.equal(readConsent({ marketingConsent: true, marketingConsentVersion: 'v9' }, 'free-hooks-saas').granted, false)
})

// ── creator legal revisions ─────────────────────────────────────────────────────────────────
test('creator legal: the revision ids moved to the brand-name revision and the accepted text is stored with each record', () => {
  assert.equal(AGREEMENT_REVISION, 'agreement-2026-12-r3')
  assert.equal(PRIVACY_REVISION, 'privacy-2026-12-r6')
  const svc = fs.readFileSync(path.join(ROOT, 'api/_lib/creator/service.js'), 'utf8')
  // each acceptance stores its own exact text + hash, so a revision bump can never rewrite an accepted document
  assert.match(svc, /agreement: \{ version: AGREEMENT_VERSION, template: 'r2', sha256: sha256\(aText\), text: aText/)
  assert.match(svc, /privacy: \{ version: PRIVACY_VERSION, sha256: sha256\(pText\), text: pText \}/)
  // an in-flight form built on an older revision is refused (409), never recorded against the new text
  assert.match(svc, /legal_version_changed/)
})

// ── brand-check exceptions ──────────────────────────────────────────────────────────────────
test('brand-check: the slogan "Made to convrt." and technical tokens are exceptions, a plain lowercase brand is not', () => {
  assert.deepEqual(incorrectReferences('Built to engage. Made to convrt.'), [])
  assert.deepEqual(incorrectReferences('Made to CONVRT Studio'), [])
  assert.equal(incorrectReferences('We at convrt love it').length, 1)
  assert.equal(incorrectReferences('Made for convrt').length, 1)
})

test('brand-check: the visual wordmark assets exist and are documented as not scanned', () => {
  assert.ok(NOT_SCANNED_ASSETS.length >= 5)
  for (const f of ['public/convrt-logo.svg', 'public/favicon.svg']) assert.ok(fs.existsSync(path.join(ROOT, f)), f)
  const doc = fs.readFileSync(path.join(ROOT, 'docs/brand-name.md'), 'utf8')
  assert.match(doc, /Made to convrt\./)
  assert.match(doc, /Old anchors/)
})
