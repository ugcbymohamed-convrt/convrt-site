// Run with: node --test tests/indexnow-exclusions.test.mjs
// EXCLUDED URLs (scripts/indexnow/exclusions.json, owner decision 2026-12-02): never sent, never counted toward the large-batch limit, and their fingerprint advances with the
// baseline so an excluded page can never be detected again, hold a run or make the workflow fail. Mocks only: nothing here calls the live API.
import test from 'node:test'
import { LIMITS } from '../scripts/indexnow/config.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { runIndexNow, formatReport } from '../scripts/indexnow/run.mjs'
import { makeDist, baseSpec, apiFetch, liveFetch, combinedFetch } from './helpers/indexnow-site.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const U = (p) => `https://www.convrt.studio${p}`
const nosleep = async () => {}
const T0 = Date.parse('2026-12-01T10:00:00Z')

async function deploy(prevSpec, nextSpec, opts = {}) {
  const base = (await runIndexNow({ distDir: makeDist(prevSpec), sha: 'aaa', fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 })).state
  const nextDist = makeDist(nextSpec)
  const api = apiFetch([200])
  const r = await runIndexNow({ distDir: nextDist, state: base, sha: 'bbb', deployment: 'd2', verifyLive: true, verifyTimeoutMs: 0, fetchImpl: combinedFetch(api, liveFetch(nextDist)), sleep: nosleep, now: () => T0 + 1000, ...opts })
  return { ...r, api, base, nextDist }
}
const sent = (api) => api.calls.flatMap((c) => c.body.urlList).sort()
const PRIVACY = [U('/privacy'), U('/es/privacy')]

test('the repository exclusion list is the four privacy pages, each with a reason', () => {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/indexnow/exclusions.json'), 'utf8')).urls
  assert.deepEqual(list.map((x) => x.url).sort(), ['https://www.convrt.studio/ar/privacy', 'https://www.convrt.studio/es/privacy', 'https://www.convrt.studio/fr/privacy', 'https://www.convrt.studio/privacy'])
  for (const x of list) assert.ok(x.reason && x.reason.length > 10)
})

test('an excluded changed URL is not sent, the others are, and the report names the exclusion', async () => {
  const next = baseSpec({ '/pricing': { description: 'Sharper.' }, '/privacy': { paragraphs: ['New privacy text.'] }, '/es/privacy': { paragraphs: ['Texto.'] } })
  const { report, api } = await deploy(baseSpec(), next, { exclude: PRIVACY.map((url) => ({ url, reason: 'owner' })) })
  assert.deepEqual(sent(api), [U('/pricing')])
  assert.deepEqual(report.excluded.map((e) => e.url).sort(), PRIVACY.sort())
  assert.equal(report.status, 'submitted')
  assert.match(formatReport(report), /Excluded by the owner/)
})

test('the excluded page fingerprint advances: the next deployment does not detect it again (no repeated failed workflow)', async () => {
  const next = baseSpec({ '/pricing': { description: 'Sharper.' }, '/privacy': { paragraphs: ['New privacy text.'] } })
  const first = await deploy(baseSpec(), next, { exclude: [{ url: U('/privacy') }] })
  const api2 = apiFetch([200])
  const again = await runIndexNow({ distDir: first.nextDist, state: first.state, sha: 'ccc', deployment: 'd3', verifyLive: true, verifyTimeoutMs: 0, fetchImpl: combinedFetch(api2, liveFetch(first.nextDist)), sleep: nosleep, now: () => T0 + 600000, exclude: [{ url: U('/privacy') }] })
  assert.equal(again.report.status, 'no-changes')
  assert.equal(api2.calls.length, 0)
  // and even WITHOUT the exclusion the page is already recorded, so it is not re-detected
  const bare = await runIndexNow({ distDir: first.nextDist, state: first.state, sha: 'ddd', deployment: 'd4', verifyLive: false, fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 + 900000 })
  assert.equal(bare.report.status, 'no-changes')
})

test('only excluded URLs changed: nothing is sent, the baseline advances, the run does not fail', async () => {
  const { report, api, state } = await deploy(baseSpec(), baseSpec({ '/privacy': { paragraphs: ['Only the privacy text changed.'] } }), { exclude: [{ url: U('/privacy') }] })
  assert.equal(report.status, 'no-changes')
  assert.equal(api.calls.length, 0)
  assert.equal(state.history.at(-1).status, 'no-changes')
})

test('excluded URLs do not count toward the large-batch limit; the safeguard still holds a genuinely large set until it is approved', async () => {
  const privacy = {}
  for (let i = 0; i < 4; i++) privacy[['/privacy', '/es/privacy', '/terms', '/about'][i]] = { paragraphs: [`Changed ${i}.`] }
  const many = { ...privacy }
  for (let i = 0; i < LIMITS.maxAutoUrls - 2; i++) many[`/blog/post-${i}`] = { h1: `Post ${i}` }
  // (limit - 2) blog posts + /terms + /about = exactly the limit sendable, + 2 excluded privacy pages = limit + 2 changed: not held because excluded pages do not count
  const ok = await deploy(baseSpec(), baseSpec(many), { exclude: [{ url: U('/privacy') }, { url: U('/es/privacy') }] })
  assert.equal(ok.report.status, 'submitted')
  assert.equal(sent(ok.api).length, LIMITS.maxAutoUrls)
  // one more sendable URL tips it over the limit: held, then released only by explicit approval
  many['/blog/post-extra'] = { h1: 'Extra' }
  const held = await deploy(baseSpec(), baseSpec(many), { exclude: [{ url: U('/privacy') }, { url: U('/es/privacy') }] })
  assert.equal(held.report.status, 'held')
  assert.equal(held.api.calls.length, 0)
  const approved = await deploy(baseSpec(), baseSpec(many), { exclude: [{ url: U('/privacy') }, { url: U('/es/privacy') }], approveLarge: true })
  assert.equal(approved.report.status, 'submitted')
  assert.ok(!sent(approved.api).includes(U('/privacy')))
  assert.equal(sent(approved.api).length, LIMITS.maxAutoUrls + 1)
})
