import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { USAGE_RIGHTS, PUBLIC_CLAIMS } from '../src/seo/businessKnowledge.js'

const w = USAGE_RIGHTS.creatorAccountAds.whitelisting

test('creator whitelisting is recorded as an optional, conditional service (owner-confirmed 2026-12-04)', () => {
  assert.equal(w.optional, true)
  assert.deepEqual(w.conditions, ['the creator\'s consent', 'platform permissions and eligibility', 'the applicable commercial agreement'])
  assert.match(w.summary, /optional service/)
  assert.match(w.conditionsText, /creator's consent, platform permissions and the applicable commercial agreement/)
  assert.match(w.notIncluded, /not included automatically in any package/)
  assert.match(w.notIncluded, /not every creator is eligible/)
})

test('whitelisting wording never claims inclusion, universal eligibility, a fixed price or unlimited duration', () => {
  const all = [w.summary, w.conditionsText, w.notIncluded].join(' ')
  assert.doesNotMatch(all, /included in (every|all|each) package/i)
  assert.doesNotMatch(all, /(?<!not )every creator (can|is eligible|will)/i)
  assert.doesNotMatch(all, /\bfree\b|\bunlimited\b|\bperpetual\b/i)
})

test('the claims register carries the owner-confirmed whitelisting claim', () => {
  const c = PUBLIC_CLAIMS.find((x) => x.id === 'creator-whitelisting')
  assert.ok(c)
  assert.equal(c.status, 'owner-confirmed')
  assert.match(c.claim, /optional service/)
  assert.match(c.claim, /creator consent, platform permissions and the applicable commercial agreement/)
})

test('existing creator-account wording (translated on the es/fr/ar pages) is unchanged', () => {
  assert.equal(USAGE_RIGHTS.panel.creatorNote, 'Creator-account advertising, including Spark Ads and Meta partnership ads, is arranged and priced separately.')
  assert.match(USAGE_RIGHTS.creatorAccountAds.summary, /where available\.$/)
})

test('docs mention the whitelisting source of truth', () => {
  const d = readFileSync(new URL('../docs/business-knowledge-and-structured-data.md', import.meta.url), 'utf8')
  assert.match(d, /creatorAccountAds\.whitelisting/)
})
