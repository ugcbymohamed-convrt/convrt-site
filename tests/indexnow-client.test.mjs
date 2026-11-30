/* IndexNow client: URL eligibility, batching, response handling, retries, dry run. All network is mocked: no test ever reaches the live API. */
import test from 'node:test'
import assert from 'node:assert/strict'
import { validateUrl, normalizeUrls, classify, submitUrls, postBatch, backoffMs, buildPayload, verifyKeyFile } from '../scripts/indexnow/client.mjs'
import { KEY, KEY_LOCATION, HOST, ENDPOINT } from '../scripts/indexnow/config.mjs'
import { apiFetch } from './helpers/indexnow-site.mjs'

const U = (p) => `https://www.convrt.studio${p}`
const nosleep = async () => {}
const noRandom = () => 0

test('payload carries host, key, keyLocation and urlList', () => {
  assert.deepEqual(buildPayload([U('/a')]), { host: 'www.convrt.studio', key: KEY, keyLocation: KEY_LOCATION, urlList: [U('/a')] })
  assert.equal(HOST, 'www.convrt.studio')
  assert.equal(ENDPOINT, 'https://api.indexnow.org/indexnow')
  assert.match(KEY, /^[A-Za-z0-9-]{8,128}$/)
})

test('only canonical https pages on www.convrt.studio are valid', () => {
  assert.ok(validateUrl(U('/pricing')).ok)
  assert.ok(validateUrl(U('/')).ok)
  assert.ok(validateUrl(U('/es/blog/cuanto-cuesta-video-ugc')).ok)
  for (const [bad, why] of [
    ['http://www.convrt.studio/pricing', /https/],
    ['https://convrt.studio/pricing', /host/],
    ['https://convrt-site-abc.vercel.app/pricing', /host/],
    ['http://localhost:5173/pricing', /https|host/],
    ['https://www.convrt.studio/pricing?utm_source=x', /tracking/],
    ['https://www.convrt.studio/pricing?package=a', /query/],
    ['https://www.convrt.studio/pricing#faq', /fragment|query/],
    [`https://www.convrt.studio/${KEY}.txt`, /key file/],
    ['https://www.convrt.studio/api/contact', /API/],
    ['https://www.convrt.studio/assets/index-abc.js', /asset/],
    ['https://www.convrt.studio/videos/hero.mp4', /asset/],
    ['https://www.convrt.studio/sitemap.xml', /asset/],
    ['/pricing', /absolute/],
  ]) {
    const v = validateUrl(bad)
    assert.equal(v.ok, false, bad)
    assert.match(v.reason, why, bad)
  }
})

test('normalizeUrls de-duplicates and reports why each URL was dropped', () => {
  const { valid, rejected } = normalizeUrls([U('/a'), U('/a'), U('/b'), 'http://www.convrt.studio/c'])
  assert.deepEqual(valid, [U('/a'), U('/b')])
  assert.deepEqual(rejected.map((r) => r.reason).sort(), ['duplicate', 'not https'])
})

test('response codes map to the documented behaviour', () => {
  assert.equal(classify(200).outcome, 'ok')
  assert.equal(classify(202).outcome, 'accepted')
  assert.deepEqual([classify(400).retry, classify(403).retry, classify(422).retry], [false, false, false])
  assert.equal(classify(403).config, true)
  assert.equal(classify(422).config, true)
  assert.equal(classify(429).retry, true)
  assert.equal(classify(500).retry, true)
  assert.equal(classify(503).retry, true)
})

test('200 and 202 are both success; a submission is "received", never "indexed"', async () => {
  for (const code of [200, 202]) {
    const api = apiFetch([code])
    const r = await submitUrls([U('/a'), U('/b')], { fetchImpl: api, sleep: nosleep })
    assert.equal(r.ok, true)
    assert.deepEqual(r.submitted, [U('/a'), U('/b')])
    assert.equal(api.calls.length, 1)
    assert.equal(api.calls[0].url, ENDPOINT)
    assert.deepEqual(api.calls[0].body.urlList, [U('/a'), U('/b')])
  }
})

test('batches respect the batch size', async () => {
  const api = apiFetch([200])
  const urls = Array.from({ length: 25 }, (_, i) => U(`/p${i}`))
  const r = await submitUrls(urls, { fetchImpl: api, sleep: nosleep, batchSize: 10 })
  assert.deepEqual(api.calls.map((c) => c.body.urlList.length), [10, 10, 5])
  assert.equal(r.submitted.length, 25)
})

test('dry run builds payloads but never calls the network', async () => {
  const api = apiFetch([500])
  const r = await submitUrls([U('/a')], { dryRun: true, fetchImpl: api })
  assert.equal(api.calls.length, 0)
  assert.equal(r.dryRun, true)
  assert.deepEqual(r.wouldSubmit, [U('/a')])
  assert.deepEqual(r.submitted, [])
  assert.equal(r.batches[0].payload.keyLocation, KEY_LOCATION)
})

test('invalid key (403) is a configuration error: no retry, remaining batches are not attempted', async () => {
  const api = apiFetch([403])
  const r = await submitUrls([U('/a'), U('/b'), U('/c')], { fetchImpl: api, sleep: nosleep, batchSize: 1 })
  assert.equal(api.calls.length, 1)
  assert.equal(r.ok, false)
  assert.equal(r.aborted, 'invalid-key')
  assert.deepEqual(r.failed.map((f) => f.outcome), ['invalid-key', 'not-attempted', 'not-attempted'])
})

test('422 and 400 are never retried', async () => {
  for (const code of [422, 400]) {
    const api = apiFetch([code])
    const r = await submitUrls([U('/a')], { fetchImpl: api, sleep: nosleep })
    assert.equal(api.calls.length, 1, `status ${code}`)
    assert.equal(r.ok, false)
  }
})

test('429 honours Retry-After, then succeeds', async () => {
  const api = apiFetch([{ status: 429, headers: { 'Retry-After': '7' } }, 200])
  const waits = []
  const r = await submitUrls([U('/a')], { fetchImpl: api, sleep: async (ms) => waits.push(ms) })
  assert.equal(api.calls.length, 2)
  assert.deepEqual(waits, [7000])
  assert.equal(r.ok, true)
  assert.equal(r.batches[0].attempts, 2)
})

test('persistent 429 stops after the attempt limit and aborts the remaining batches (rate limit)', async () => {
  const api = apiFetch([429])
  const waits = []
  const r = await submitUrls([U('/a'), U('/b')], { fetchImpl: api, sleep: async (ms) => waits.push(ms), batchSize: 1, maxAttempts: 3, random: noRandom })
  assert.equal(api.calls.length, 3)
  assert.equal(r.aborted, 'rate-limited')
  assert.equal(r.ok, false)
  assert.equal(r.submitted.length, 0)
  assert.equal(r.failed.length, 2)
})

test('temporary 5xx failures retry with exponential backoff and recover', async () => {
  const api = apiFetch([503, 500, 200])
  const waits = []
  const r = await submitUrls([U('/a')], { fetchImpl: api, sleep: async (ms) => waits.push(ms), random: noRandom })
  assert.equal(r.ok, true)
  assert.equal(api.calls.length, 3)
  assert.deepEqual(waits, [2000, 4000])
  assert.equal(backoffMs(3, { random: noRandom }), 8000)
  assert.equal(backoffMs(20, { random: noRandom }), 60000)
})

test('persistent 5xx gives up after the limit and reports the failure', async () => {
  const api = apiFetch([502])
  const r = await submitUrls([U('/a')], { fetchImpl: api, sleep: nosleep, maxAttempts: 3 })
  assert.equal(api.calls.length, 3)
  assert.equal(r.ok, false)
  assert.equal(r.failed[0].outcome, 'server-error')
})

test('a timeout aborts the request and is retried', async () => {
  const api = apiFetch(['timeout', 200])
  const r = await submitUrls([U('/a')], { fetchImpl: api, sleep: nosleep, timeoutMs: 15 })
  assert.equal(r.ok, true)
  assert.equal(api.calls.length, 2)
  const only = await postBatch([U('/a')], { fetchImpl: apiFetch(['timeout']), sleep: nosleep, timeoutMs: 10, maxAttempts: 2 })
  assert.equal(only.outcome, 'timeout')
  assert.equal(only.exhausted, true)
})

test('network errors are retried; invalid URLs never reach the API', async () => {
  const api = apiFetch(['network', 200])
  const r = await submitUrls([U('/a'), 'https://evil.example/x', U('/b?utm_source=a')], { fetchImpl: api, sleep: nosleep })
  assert.equal(r.ok, true)
  assert.deepEqual(api.calls[0].body.urlList, [U('/a')])
  assert.equal(r.rejected.length, 2)
})

test('key file verification checks status, no redirect, text/plain and the exact key', async () => {
  const good = async () => ({ status: 200, headers: { get: () => 'text/plain; charset=utf-8' }, text: async () => KEY })
  assert.equal((await verifyKeyFile({ fetchImpl: good })).ok, true)
  const html = async () => ({ status: 200, headers: { get: () => 'text/html' }, text: async () => '<html></html>' })
  const bad = await verifyKeyFile({ fetchImpl: html })
  assert.equal(bad.ok, false)
  assert.equal(bad.checks.exactKey, false)
  const redirect = async () => ({ status: 308, headers: { get: () => 'text/plain' }, text: async () => '' })
  assert.equal((await verifyKeyFile({ fetchImpl: redirect })).ok, false)
})
