/* IndexNow submission client: URL validation, de-duplication, batching, timeouts, response handling, bounded retries, dry run.
   No dependencies; `fetch`, `sleep` and `log` are injectable so every branch is tested without touching the network.

   A 200/202 only means the search engine RECEIVED the URLs. It says nothing about crawling, indexing or ranking: callers must word
   their logs and reports that way. */

import { ENDPOINT, HOST, SITE_URL, KEY, KEY_FILE, KEY_LOCATION, LIMITS, TRACKING_PARAMS } from './config.mjs'

const ASSET_EXT = /\.(?:js|mjs|css|map|json|xml|txt|ico|png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|m3u8|woff2?|ttf|otf|pdf|zip)$/i
const API_PATH = /^\/api(?:\/|$)/

/* → { ok:true, url } | { ok:false, url, reason }.  Only canonical page URLs on https://www.convrt.studio pass. */
export function validateUrl(raw, { host = HOST } = {}) {
  let u
  try {
    u = new URL(String(raw).trim())
  } catch {
    return { ok: false, url: String(raw), reason: 'not an absolute URL' }
  }
  if (u.protocol !== 'https:') return { ok: false, url: String(raw), reason: 'not https' }
  if (u.hostname !== host) return { ok: false, url: String(raw), reason: `host is not ${host}` }
  if (u.port) return { ok: false, url: String(raw), reason: 'explicit port' }
  if (u.username || u.password) return { ok: false, url: String(raw), reason: 'credentials in URL' }
  if (u.search || u.hash) {
    const tracking = [...u.searchParams.keys()].some((k) => TRACKING_PARAMS.test(k))
    return { ok: false, url: String(raw), reason: tracking ? 'tracking parameters' : 'query string or fragment (canonical pages have none)' }
  }
  if (u.pathname === `/${KEY_FILE}` || /^\/[0-9a-f-]{8,128}\.txt$/i.test(u.pathname)) return { ok: false, url: String(raw), reason: 'key file' }
  if (API_PATH.test(u.pathname)) return { ok: false, url: String(raw), reason: 'API endpoint' }
  if (/^\/(assets|fonts|videos|portfolio|clients|creators|showcase|roadmap|og)\//.test(u.pathname) || ASSET_EXT.test(u.pathname)) return { ok: false, url: String(raw), reason: 'asset or media file' }
  return { ok: true, url: u.href }
}

/* Validate + de-duplicate (exact URL, after URL normalisation). Order is kept. */
export function normalizeUrls(list, opts) {
  const valid = []
  const rejected = []
  const seen = new Set()
  for (const raw of list ?? []) {
    const v = validateUrl(raw, opts)
    if (!v.ok) { rejected.push({ url: v.url, reason: v.reason }); continue }
    if (seen.has(v.url)) { rejected.push({ url: v.url, reason: 'duplicate' }); continue }
    seen.add(v.url)
    valid.push(v.url)
  }
  return { valid, rejected }
}

/* HTTP status → what to do. */
export function classify(status) {
  if (status === 200) return { outcome: 'ok', retry: false }
  if (status === 202) return { outcome: 'accepted', retry: false } // received; key validation pending (normal for a first submission)
  if (status === 403) return { outcome: 'invalid-key', retry: false, config: true } // key not found at keyLocation, or key not in the file
  if (status === 422) return { outcome: 'unprocessable', retry: false, config: true } // URLs not on the host, or key schema mismatch
  if (status === 400) return { outcome: 'bad-request', retry: false }
  if (status === 429) return { outcome: 'rate-limited', retry: true }
  if (status >= 500 || status === 408) return { outcome: 'server-error', retry: true }
  return { outcome: `http-${status}`, retry: false }
}

export const isSuccess = (outcome) => outcome === 'ok' || outcome === 'accepted'

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms))

const retryAfterMs = (res) => {
  const h = res?.headers?.get?.('retry-after')
  if (!h) return null
  const secs = Number(h)
  if (Number.isFinite(secs)) return Math.max(0, secs * 1000)
  const when = Date.parse(h)
  return Number.isNaN(when) ? null : Math.max(0, when - Date.now())
}

export const backoffMs = (attempt, { base = LIMITS.baseBackoffMs, max = LIMITS.maxBackoffMs, random = Math.random } = {}) =>
  Math.min(max, base * 2 ** (attempt - 1) * (1 + random() * 0.25))

export const buildPayload = (urls) => ({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: urls })

/* POST one batch with timeout + bounded retries. Returns { status, outcome, attempts, error? }. */
export async function postBatch(urls, { fetchImpl = globalThis.fetch, sleep = defaultSleep, log = () => {}, endpoint = ENDPOINT, timeoutMs = LIMITS.timeoutMs, maxAttempts = LIMITS.maxAttempts, random } = {}) {
  let last
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), timeoutMs)
    let res
    try {
      res = await fetchImpl(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(buildPayload(urls)), signal: ctl.signal })
      clearTimeout(timer)
    } catch (e) {
      clearTimeout(timer)
      const timedOut = e?.name === 'AbortError' || ctl.signal.aborted
      last = { status: 0, outcome: timedOut ? 'timeout' : 'network-error', attempts: attempt, error: timedOut ? `timed out after ${timeoutMs} ms` : String(e?.message ?? e) }
      log({ level: 'warn', event: 'attempt-failed', attempt, outcome: last.outcome, error: last.error, urls: urls.length })
      if (attempt < maxAttempts) await sleep(backoffMs(attempt, { random }))
      continue
    }
    const c = classify(res.status)
    last = { status: res.status, outcome: c.outcome, attempts: attempt, config: Boolean(c.config) }
    log({ level: isSuccess(c.outcome) ? 'info' : 'warn', event: 'response', attempt, status: res.status, outcome: c.outcome, urls: urls.length })
    if (!c.retry) return last // success, or a permanent error that retrying cannot fix
    if (attempt < maxAttempts) await sleep(Math.min(LIMITS.maxBackoffMs, retryAfterMs(res) ?? backoffMs(attempt, { random })))
  }
  return { ...last, exhausted: true }
}

/* Submit any number of URLs: validate, de-duplicate, batch, send.
   → { ok, dryRun, submitted:[urls], failed:[{url, outcome, status}], rejected:[{url, reason}], batches:[...], aborted? }
   Stops early (and reports the rest as failed) on an invalid-key/unprocessable answer or when rate limiting persists: more requests would not help. */
export async function submitUrls(list, { dryRun = false, batchSize = LIMITS.batchSize, log = () => {}, ...net } = {}) {
  const { valid, rejected } = normalizeUrls(list)
  for (const r of rejected) log({ level: 'warn', event: 'rejected', url: r.url, reason: r.reason })
  const result = { ok: true, dryRun, submitted: [], failed: [], rejected, batches: [] }
  if (!valid.length) return result
  if (dryRun) {
    for (let i = 0; i < valid.length; i += batchSize) {
      const chunk = valid.slice(i, i + batchSize)
      result.batches.push({ urls: chunk, outcome: 'dry-run', payload: buildPayload(chunk) })
      log({ level: 'info', event: 'dry-run', urls: chunk })
    }
    result.submitted = [] // nothing was sent
    result.wouldSubmit = valid
    return result
  }
  for (let i = 0; i < valid.length; i += batchSize) {
    const chunk = valid.slice(i, i + batchSize)
    const r = await postBatch(chunk, { log, ...net })
    result.batches.push({ urls: chunk, ...r })
    if (isSuccess(r.outcome)) {
      result.submitted.push(...chunk)
    } else {
      result.ok = false
      result.failed.push(...chunk.map((url) => ({ url, outcome: r.outcome, status: r.status })))
      if (r.config || r.outcome === 'rate-limited') {
        result.aborted = r.outcome
        const rest = valid.slice(i + batchSize)
        result.failed.push(...rest.map((url) => ({ url, outcome: 'not-attempted', status: 0 })))
        break
      }
    }
  }
  return result
}

/* Fetch the key file the way a search engine does and confirm it holds exactly the key. */
export async function verifyKeyFile({ fetchImpl = globalThis.fetch, location = KEY_LOCATION, key = KEY } = {}) {
  const res = await fetchImpl(location, { redirect: 'manual' })
  const body = (await res.text()).trim()
  const type = res.headers.get('content-type') ?? ''
  const checks = { status200: res.status === 200, noRedirect: res.status < 300 || res.status >= 400, plainText: /^text\/plain/i.test(type), exactKey: body === key }
  return { ok: Object.values(checks).every(Boolean), location, status: res.status, contentType: type, checks }
}

export { SITE_URL }
