/* "Is the deployment really live?" check, run before anything is submitted. The CI job builds the deployed commit itself; this fetches the
   production URL and compares what a crawler would read with that build (same normalisation as the manifest, so analytics scripts, hashed asset
   names and whitespace never matter). A URL that does not match yet is NOT submitted and stays pending: it is retried by the next run. */

import { fullFingerprint } from './manifest.mjs'
import { extractPage, urlKey } from './inventory.mjs'

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url, fetchImpl) {
  const res = await fetchImpl(url, { redirect: 'manual', headers: { 'cache-control': 'no-cache', 'user-agent': 'convrt-indexnow-verify/1' } })
  const body = res.status === 200 ? await res.text() : ''
  return { status: res.status, xRobots: res.headers.get('x-robots-tag') ?? '', body }
}

/* entry = one item of diffManifests().submit; local = readInventory().pages (the CI build).  → { ok, reason } */
export async function checkOne(entry, local, fetchImpl) {
  let r
  try {
    r = await get(entry.url, fetchImpl)
  } catch (e) {
    return { ok: false, reason: `fetch failed: ${e.message}` }
  }
  const retired = ['removed', 'redirected', 'deindexed', 'canonicalized']
  if (entry.reason === 'removed') return r.status === 404 || r.status === 410 ? { ok: true } : { ok: false, reason: `expected 404/410, live answers ${r.status}` }
  if (entry.reason === 'redirected') return [301, 302, 307, 308].includes(r.status) ? { ok: true } : { ok: false, reason: `expected a redirect, live answers ${r.status}` }
  if (r.status !== 200) return { ok: false, reason: `live answers ${r.status}` }
  const live = extractPage(r.body)
  if (entry.reason === 'deindexed') return /noindex/i.test(r.xRobots) || live.robots.includes('noindex') ? { ok: true } : { ok: false, reason: 'live page is not noindex yet' }
  if (entry.reason === 'canonicalized') return live.canonical && urlKey(live.canonical) !== urlKey(entry.url) ? { ok: true } : { ok: false, reason: 'live canonical not updated yet' }
  if (retired.includes(entry.reason)) return { ok: true }
  const expected = local[entry.key]
  if (!expected) return { ok: false, reason: 'page missing from the local build' }
  if (/noindex/i.test(r.xRobots)) return { ok: false, reason: 'live response carries X-Robots-Tag: noindex' }
  return fullFingerprint(live) === fullFingerprint(expected) ? { ok: true } : { ok: false, reason: 'live content differs from the deployed commit (an older or newer deployment is serving)' }
}

/* Polls until every entry matches or the timeout passes. → { ready:[entries], notReady:[{...entry, reason}] } */
export async function waitForLive(entries, local, { fetchImpl = globalThis.fetch, sleep = defaultSleep, timeoutMs = 5 * 60 * 1000, intervalMs = 20000, log = () => {} } = {}) {
  let waiting = [...entries]
  const ready = []
  let elapsed = 0
  const reasons = new Map()
  for (;;) {
    const next = []
    for (const e of waiting) {
      const c = await checkOne(e, local, fetchImpl)
      if (c.ok) ready.push(e)
      else { next.push(e); reasons.set(e.url, c.reason) }
    }
    waiting = next
    if (!waiting.length || elapsed >= timeoutMs) break
    log({ level: 'info', event: 'waiting-for-live', pending: waiting.length, elapsedMs: elapsed })
    await sleep(intervalMs)
    elapsed += intervalMs
  }
  return { ready, notReady: waiting.map((e) => ({ ...e, why: reasons.get(e.url) })) }
}
