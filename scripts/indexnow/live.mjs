/* "Is the deployment really live?" check, run before anything is submitted. The CI job builds the deployed commit itself; this fetches the
   production URL and compares what a crawler would read with that build (same normalisation as the manifest, so analytics scripts, hashed asset
   names and whitespace never matter). A URL that does not match yet is NOT submitted and stays pending: it is retried by the next run. */

import { fullFingerprint } from './manifest.mjs'
import { extractPage, urlKey } from './inventory.mjs'
import { SITE_URL } from './config.mjs'

/* A page may be announced only if it carries real content: at least one headline and some body text outside the site chrome. An empty application root or a metadata-only page
   (4 Dec 2026: Search Console rendered one as a black page) has neither, and must never be submitted. `page` = extractPage() output. */
export const hasRealContent = (page) => Boolean(page && (page.h1 || page.headings.some((h) => /^h1:/i.test(h))) && page.text.join(' ').length > 0)

const defaultSleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url, fetchImpl) {
  const res = await fetchImpl(url, { redirect: 'manual', headers: { 'cache-control': 'no-cache', 'user-agent': 'convrt-indexnow-verify/1' } })
  const body = res.status === 200 ? await res.text() : ''
  return { status: res.status, xRobots: res.headers.get('x-robots-tag') ?? '', body }
}

/* robots.txt: the rules of the `*` group (what a generic crawler may fetch). A missing robots.txt (404) allows everything; any other failure makes the check inconclusive. */
export function parseRobots(text) {
  const rules = []
  const sitemaps = []
  let applies = false
  let inAgents = false
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim()
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/)
    if (!m) continue
    const k = m[1].toLowerCase(), v = m[2].trim()
    if (k === 'sitemap') { sitemaps.push(v); continue }
    if (k === 'user-agent') { applies = (inAgents ? applies : false) || v === '*'; inAgents = true; continue }
    inAgents = false
    if (applies && (k === 'disallow' || k === 'allow') && v) rules.push({ allow: k === 'allow', path: v })
  }
  return { rules, sitemaps }
}
const ruleRegex = (path) => new RegExp(`^${path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}`)
/* Longest matching rule wins; Allow wins a tie (RFC 9309). */
export function robotsAllows(rules, pathname) {
  let best = null
  for (const r of rules) if (ruleRegex(r.path).test(pathname) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r
  return !best || best.allow
}

/* What production says about crawling and sitemaps: robots.txt rules plus every URL listed in the production sitemaps. → { rules, listed:Set<key> } or { error } */
export async function loadGuards(fetchImpl, base = SITE_URL) {
  const get1 = async (path) => {
    const r = await fetchImpl(`${base}${path}`, { redirect: 'follow', headers: { 'cache-control': 'no-cache', 'user-agent': 'convrt-indexnow-verify/1' } })
    return { status: r.status, text: r.status === 200 ? await r.text() : '' }
  }
  try {
    const robots = await get1('/robots.txt')
    if (robots.status !== 200 && robots.status !== 404) return { error: `robots.txt answers ${robots.status}` }
    const parsed = robots.status === 200 ? parseRobots(robots.text) : { rules: [], sitemaps: [] }
    const maps = (parsed.sitemaps.length ? parsed.sitemaps : [`${base}/sitemap.xml`]).filter((u) => u.startsWith(`${base}/`))
    const listed = new Set()
    for (const u of maps) {
      const sm = await get1(new URL(u).pathname)
      if (sm.status !== 200) return { error: `sitemap ${new URL(u).pathname} answers ${sm.status}` }
      for (const m of sm.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) listed.add(urlKey(m[1]))
    }
    return { rules: parsed.rules, listed }
  } catch (e) {
    return { error: `could not read robots.txt/sitemap: ${e.message}` }
  }
}

/* entry = one item of diffManifests().submit; local = readInventory().pages (the CI build); guards = loadGuards().  → { ok, reason } */
export async function checkOne(entry, local, fetchImpl, guards) {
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
  if (live.robots.includes('noindex')) return { ok: false, reason: 'live page carries a noindex robots meta tag' }
  if (!live.canonical || urlKey(live.canonical) !== urlKey(entry.url)) return { ok: false, reason: `live canonical is ${live.canonical || 'missing'}, not the page itself` }
  if (guards) {
    if (guards.error) return { ok: false, reason: guards.error }
    if (!robotsAllows(guards.rules, new URL(entry.url).pathname)) return { ok: false, reason: 'blocked by robots.txt' }
    if (!guards.listed.has(urlKey(entry.url))) return { ok: false, reason: 'not listed in the production sitemap' }
  }
  if (!hasRealContent(live)) return { ok: false, reason: 'live page has no real content (empty application root or metadata only): not announced' }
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
    const guards = await loadGuards(fetchImpl)
    for (const e of waiting) {
      const c = await checkOne(e, local, fetchImpl, guards)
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
