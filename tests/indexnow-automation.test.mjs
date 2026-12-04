/* Fully automatic IndexNow policy (owner decision 4 Dec 2026): 1-60 verified URLs go out on their own (raised from 40 on 4 Dec 2026), more than 60 in the whole pending batch needs approve_large,
   zero changes make no API request. Every scenario runs on synthetic builds with mocked IndexNow and a mocked production site: nothing here touches the network.
   Run with: node --test tests/indexnow-automation.test.mjs */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { runIndexNow, formatReport } from '../scripts/indexnow/run.mjs'
import { LIMITS } from '../scripts/indexnow/config.mjs'
import { parseRobots, robotsAllows } from '../scripts/indexnow/live.mjs'
import { buildManifest } from '../scripts/indexnow/manifest.mjs'
import { diffManifests } from '../scripts/indexnow/diff.mjs'
import { makeDist, baseSpec, apiFetch, liveFetch, combinedFetch } from './helpers/indexnow-site.mjs'

const U = (p) => `https://www.convrt.studio${p}`
const nosleep = async () => {}
const T0 = Date.parse('2026-12-04T10:00:00Z')

/* n new blog pages = the batch a publishing run produces (5 articles x 4 locales = 20). */
const posts = (n, from = 0) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`/blog/post-${from + i}`, { h1: `Post ${from + i}` }]))

async function baseline(spec = baseSpec()) {
  return (await runIndexNow({ distDir: makeDist(spec), sha: 'aaa', fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 })).state
}
/* One production deployment of `spec` on top of `state`. `live` = what production serves (defaults to the same build). */
async function deploy(spec, state, { script = [200], live, dist, deployment = 'dep', ...opts } = {}) {
  const d = dist ?? makeDist(spec)
  const api = apiFetch(script)
  const r = await runIndexNow({ distDir: d, state, sha: 'bbb', deployment, verifyLive: true, verifyTimeoutMs: 0, fetchImpl: combinedFetch(api, liveFetch(live ?? d)), sleep: nosleep, now: () => T0 + 3600e3, ...opts })
  return { ...r, api }
}
const sent = (api) => api.calls.flatMap((c) => c.body.urlList)

test('the approval threshold lives in one place and is 60 (5 articles x 4 languages = 20 new + up to 40 reciprocal edits)', () => {
  assert.equal(LIMITS.maxAutoUrls, 60)
  assert.equal(LIMITS.maxAutoRemovals, 10)
  for (const f of ['run.mjs', 'cli.mjs', 'client.mjs', 'diff.mjs', 'live.mjs']) {
    assert.doesNotMatch(fs.readFileSync(new URL(`../scripts/indexnow/${f}`, import.meta.url), 'utf8'), /\b(30|40|60)\b\s*(URLs|urls)|maxAutoUrls\s*[:=]\s*\d/, `${f} must read LIMITS.maxAutoUrls, not hard-code it`)
  }
})

test('a normal editorial batch (5 articles x 4 languages = 20 new URLs) is sent automatically, once, with no approval', async () => {
  const state = await baseline()
  const r = await deploy(baseSpec(posts(20)), state)
  assert.equal(r.report.status, 'submitted')
  assert.equal(r.api.calls.length, 1)
  assert.equal(sent(r.api).length, 20)
  assert.equal(r.report.approvalRequired, false)
  assert.match(formatReport(r.report), /Manual approval: not required \(20 URLs/)
})

test('exactly the limit is sent automatically; one more is held as a whole (nothing sent, state untouched, never split)', async () => {
  const N = LIMITS.maxAutoUrls
  const state = await baseline()
  const atLimit = await deploy(baseSpec(posts(N)), state)
  assert.equal(atLimit.report.status, 'submitted')
  assert.equal(sent(atLimit.api).length, N)
  const over = await deploy(baseSpec(posts(N + 1)), state)
  assert.equal(over.report.status, 'held')
  assert.equal(over.api.calls.length, 0, 'no partial request of N + 1')
  assert.deepEqual(over.state, state, 'the saved state does not advance')
  assert.equal(over.report.approvalRequired, true)
  assert.match(formatReport(over.report), new RegExp(`Manual approval: REQUIRED \\(${N + 1} URLs > ${N}\\); nothing was sent`))
  const approved = await deploy(baseSpec(posts(N + 1)), state, { approveLarge: true })
  assert.equal(approved.report.status, 'submitted')
  assert.equal(sent(approved.api).length, N + 1)
  assert.match(formatReport(approved.report), /GIVEN with approve_large/)
})

/* The normal worst case: 5 articles x 4 languages = 20 new URLs plus 2 reciprocal related-link edits per article per language = 40 updated pages. */
test('the standard publishing day (20 new pages + 40 reciprocal-link edits = 60 URLs) goes out automatically in one request', async () => {
  const old = posts(40, 1000)
  const state = await baseline(baseSpec(old))
  const edited = Object.fromEntries(Object.entries(old).map(([k, v]) => [k, { ...v, h1: `${v.h1} (related link added)` }]))
  const r = await deploy(baseSpec({ ...edited, ...posts(20) }), state)
  assert.equal(r.report.status, 'submitted')
  assert.equal(r.report.counts.new, 20)
  assert.equal(r.report.counts.updated, 40)
  assert.equal(r.api.calls.length, 1)
  assert.equal(sent(r.api).length, 60)
  assert.equal(r.report.approvalRequired, false)
})

test('an unexpected number of removals is held for approval even when the total is far below the limit', async () => {
  const gone = posts(LIMITS.maxAutoRemovals + 1, 2000)
  const state = await baseline(baseSpec(gone))
  const r = await deploy(baseSpec(), state)
  assert.equal(r.report.status, 'held')
  assert.equal(r.report.approvalReason, 'removals')
  assert.equal(r.api.calls.length, 0)
  assert.deepEqual(r.state, state)
  assert.match(formatReport(r.report), /REQUIRED \(more than 10 deleted\/redirected\/de-indexed URLs\); nothing was sent/)
  const few = await deploy(baseSpec(), await baseline(baseSpec(posts(LIMITS.maxAutoRemovals, 2000))))
  assert.equal(few.report.approvalRequired, false, 'up to the removal limit is automatic')
})

test('a deployment with no meaningful change makes no API request and finishes successfully', async () => {
  const state = await baseline()
  const r = await deploy(baseSpec(), state)
  assert.equal(r.report.status, 'no-changes')
  assert.equal(r.api.calls.length, 0)
  assert.match(formatReport(r.report), /API responses: none \(no request was made\)/)
})

test('an existing pending backlog counts toward the limit: pending + new is one batch, so it cannot be dribbled out under the threshold', async () => {
  const state = await baseline()
  // Most of the limit is "not live yet" (production still serves the old site), so those pages stay pending after the first run.
  const P = LIMITS.maxAutoUrls - 2
  const first = await deploy(baseSpec(posts(P)), state, { live: makeDist(baseSpec()), deployment: 'dep-1' })
  assert.equal(first.api.calls.length, 0)
  assert.equal(first.report.pending.length, P)
  assert.deepEqual(first.state.baseline.manifest.pages['/blog/post-0'], undefined, 'pending pages keep their OLD (absent) baseline entry')
  // The next deployment adds 5 more. P pending + 5 new > limit: held as one batch, although the new part alone is only 5.
  const next = await deploy(baseSpec(posts(P + 5)), first.state, { deployment: 'dep-2' })
  assert.equal(next.report.status, 'held')
  assert.equal(next.api.calls.length, 0)
  // Without the extra 5 the backlog is P and goes out automatically as soon as production serves it.
  const recovered = await deploy(baseSpec(posts(P)), first.state, { deployment: 'dep-recover' })
  assert.equal(recovered.report.status, 'submitted')
  assert.equal(sent(recovered.api).length, P)
  assert.equal((await deploy(baseSpec(posts(P)), recovered.state, { deployment: 'dep-after' })).report.status, 'no-changes')
})

test('a duplicate deployment event is processed once and sends nothing the second time', async () => {
  const state = await baseline()
  const a = await deploy(baseSpec(posts(3)), state, { deployment: 'same-id' })
  assert.equal(a.api.calls.length, 1)
  const b = await deploy(baseSpec(posts(3)), a.state, { deployment: 'same-id' })
  assert.equal(b.report.status, 'duplicate')
  assert.equal(b.api.calls.length, 0)
})

test('temporary API failure: bounded retries with backoff, then success; a persistent failure leaves everything pending and the next run recovers', async () => {
  const state = await baseline()
  const waits = []
  const flaky = await deploy(baseSpec(posts(5)), state, { script: [503, 503, 200], sleep: async (ms) => waits.push(ms) })
  assert.equal(flaky.report.status, 'submitted')
  assert.equal(flaky.api.calls.length, 3)
  assert.equal(waits.length, 2)
  const down = await deploy(baseSpec(posts(5)), state, { script: [503] })
  assert.equal(down.report.status, 'failed')
  assert.equal(down.api.calls.length, LIMITS.maxAttempts)
  assert.equal(down.report.pending.length, 5)
  const retry = await deploy(baseSpec(posts(5)), down.state, { deployment: 'next' }) // the 6-hourly recovery run: same content, nothing new
  assert.equal(retry.report.status, 'submitted')
  assert.equal(sent(retry.api).length, 5)
})

test('HTTP 202 is reported as received with key validation pending; 429 respects Retry-After and keeps URLs pending; 403/422 stop at once', async () => {
  const state = await baseline()
  const a = await deploy(baseSpec(posts(2)), state, { script: [202] })
  assert.equal(a.report.status, 'submitted')
  assert.deepEqual(a.report.accepted.sort(), [U('/blog/post-0'), U('/blog/post-1')])
  assert.match(formatReport(a.report), /awaiting key validation \(HTTP 202\): 2/)
  const waits = []
  const rl = await deploy(baseSpec(posts(2)), state, { script: [{ status: 429, headers: { 'Retry-After': '7' } }], sleep: async (ms) => waits.push(ms) })
  assert.equal(rl.report.status, 'failed')
  assert.ok(waits.every((w) => w >= 7000))
  for (const code of [400, 403, 422]) {
    const bad = await deploy(baseSpec(posts(2)), state, { script: [code] })
    assert.equal(bad.api.calls.length, 1, `${code} is not retried`)
    assert.equal(bad.report.status, 'failed')
    assert.equal(bad.report.pending.length, 2)
  }
})

test('live verification: noindex, a wrong canonical, a robots.txt block or a missing sitemap entry each keep a URL out (pending, not lost)', async () => {
  const state = await baseline()
  const spec = baseSpec(posts(1))
  const cases = {
    'noindex in the live page': makeDist(baseSpec({ '/blog/post-0': { h1: 'Post 0', robots: 'noindex, follow' } })),
    'canonical pointing elsewhere on the live page': makeDist(baseSpec({ '/blog/post-0': { h1: 'Post 0', canonical: U('/pricing') } })),
    'robots.txt block': makeDist(spec, { extra: { 'robots.txt': 'User-agent: *\nDisallow: /blog/\nSitemap: https://www.convrt.studio/sitemap.xml\n' } }),
    'missing from the production sitemap': makeDist(spec, { extra: { 'sitemap.xml': '<urlset><url><loc>https://www.convrt.studio/pricing</loc></url></urlset>' } }),
    'robots.txt unavailable (5xx)': null,
  }
  for (const [name, live] of Object.entries(cases)) {
    const api = apiFetch()
    const d = makeDist(spec)
    const liveImpl = live ? liveFetch(live) : async (u, i) => (String(u).endsWith('/robots.txt') ? { status: 503, headers: { get: () => null }, text: async () => '' } : liveFetch(d)(u, i))
    const r = await runIndexNow({ distDir: d, state, sha: 'bbb', deployment: name, verifyLive: true, verifyTimeoutMs: 0, fetchImpl: combinedFetch(api, liveImpl), sleep: nosleep, now: () => T0 })
    assert.equal(api.calls.length, 0, `${name}: nothing sent`)
    assert.equal(r.report.pending.length, 1, `${name}: stays pending`)
    assert.ok(r.report.notLive[0].why, `${name}: has a reason`)
  }
})

test('a new page that is noindex or canonical elsewhere is never a candidate; preview/staging hosts are rejected by URL validation', async () => {
  const state = await baseline()
  const r = await deploy(baseSpec({ '/blog/hidden': { h1: 'Hidden', robots: 'noindex, follow' }, '/blog/dup': { h1: 'Dup', canonical: U('/pricing') } }), state)
  assert.equal(r.report.status, 'no-changes')
  assert.equal(r.api.calls.length, 0)
  const { submitUrls } = await import('../scripts/indexnow/client.mjs')
  const res = await submitUrls(['https://convrt-site-git-feature-x.vercel.app/blog/a', 'https://staging.convrt.studio/blog/a', 'https://www.convrt.studio/blog/a?utm_source=x'], { dryRun: true })
  assert.equal(res.rejected.length, 3)
  assert.deepEqual(res.wouldSubmit ?? [], [])
})

test('deleted pages are handled separately (404 / redirect checked live) and listed under Deleted URLs', async () => {
  const state = await baseline()
  const r = await deploy(baseSpec({ '/about': null }), state)
  assert.equal(r.report.status, 'submitted')
  assert.deepEqual(sent(r.api), [U('/about')])
  const md = formatReport(r.report)
  assert.match(md, /\*\*Deleted URLs \(1\)\*\*/)
  assert.doesNotMatch(md, /Newly discovered/)
})

test('the report lists every required section and never calls a submission "indexed"', async () => {
  const state = await baseline()
  const r = await deploy(baseSpec({ ...posts(2), '/pricing': { description: 'Changed.' } }), state)
  const md = formatReport(r.report)
  for (const needle of ['Deployment commit', 'Newly discovered URLs (2)', 'Updated URLs (1)', 'Successfully submitted: 3', 'awaiting key validation', 'Skipped, unchanged', 'Invalid', 'Failed submissions: 0', 'Remaining pending', 'API responses: 200 ok', 'Manual approval: not required']) {
    assert.ok(md.includes(needle), `report is missing: ${needle}\n${md}`)
  }
  assert.doesNotMatch(md, /\bindexed\b(?!\.|,)/i.source ? /was indexed|confirmed indexing|are indexed/i : /x/)
  assert.match(md, /does not mean the page was crawled, indexed or ranked/)
})

test('robots.txt parsing: * group, longest match wins, Allow beats Disallow on a tie', () => {
  const { rules, sitemaps } = parseRobots('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /blog/draft\nAllow: /blog/draft/public\n\nSitemap: https://www.convrt.studio/sitemap.xml')
  assert.deepEqual(sitemaps, ['https://www.convrt.studio/sitemap.xml'])
  assert.equal(robotsAllows(rules, '/blog/post'), true)
  assert.equal(robotsAllows(rules, '/api/x'), false)
  assert.equal(robotsAllows(rules, '/blog/draft/a'), false)
  assert.equal(robotsAllows(rules, '/blog/draft/public/a'), true)
  assert.equal(robotsAllows(parseRobots('User-agent: Googlebot\nDisallow: /').rules, '/x'), true)
})

test('workflow: one at a time, state commits cannot loop, preview/failed deployments never run, nothing secret, recovery every 6 hours without approval', () => {
  const wf = fs.readFileSync(new URL('../scripts/indexnow/indexnow.workflow.yml', import.meta.url), 'utf8')
  assert.match(wf, /concurrency:\s*\n\s*group: indexnow\s*\n\s*cancel-in-progress: false/)
  assert.match(wf, /\[skip ci\] \[vercel skip\]/)
  assert.match(wf, /"deploymentEnabled": false/)
  assert.match(wf, /cron: '23 \*\/6 \* \* \*'/)
  assert.match(wf, /APPROVE_LARGE: \$\{\{ github\.event_name == 'workflow_dispatch' && inputs\.approve_large \}\}/, 'only a manual dispatch can carry approve_large')
  assert.match(wf, /--verify-live/)
})

// ── content gate (4 Dec 2026): a page without real content is never announced ─────────────────────────────────────────
test('content gate: a built page with an empty application root is never sent, stays pending, and the real pages still go out', async () => {
  const state = await baseline()
  const spec = baseSpec({ '/blog/hollow': { hollow: true }, '/blog/solid': { h1: 'Solid article' } })
  const r = await deploy(spec, state)
  assert.deepEqual(sent(r.api), [U('/blog/solid')], 'only the page with content is submitted')
  assert.ok(r.report.notLive.some((n) => n.url === U('/blog/hollow') && /no real content/.test(n.why)), 'the hollow page is reported with the reason')
  assert.ok(r.report.pending.some((p) => p.url === U('/blog/hollow')), 'it stays pending so it is retried after the fix')
  assert.equal(r.report.status, 'partial')
})

test('content gate: production serving an empty application root for a URL blocks that URL, even when it matches the build', async () => {
  const state = await baseline()
  const spec = baseSpec({ '/blog/live-hollow': { h1: 'Looks fine in the build' } })
  const built = makeDist(spec)
  const live = makeDist(baseSpec({ '/blog/live-hollow': { hollow: true } }))
  const r = await deploy(spec, state, { dist: built, live })
  assert.equal(sent(r.api).length, 0)
  assert.ok(r.report.notLive.some((n) => n.url === U('/blog/live-hollow') && /(no real content|differs)/.test(n.why)), JSON.stringify(r.report.notLive))
})

/* Day3 (4 Dec 2026): 8 new pages + 16 related-link edits were reported as 49 changes because 25 UNTOUCHED pages had their own-part hashes move:
   a card block became "shared" (>= sharedMinPages pages) or stopped being shared as other pages changed. Identical pages are not changes. */
test('a page whose content is identical is not re-submitted when only the shared-block classification moved', () => {
  const page = (key, over = {}) => ({ key, kind: 'indexable', url: `https://www.convrt.studio${key}`, lang: 'en', title: 'T', description: 'D', canonical: `https://www.convrt.studio${key}`, robots: 'index', hreflang: [], social: [], headings: ['h'], text: ['own text'], media: [], jsonld: [], ...over })
  const card = 'card: Video Advertising Statistics'
  const pagesBefore = {}
  const pagesAfter = {}
  // 5 pages carry the card (below sharedMinPages = 6 -> it is page content); then a sixth page gets it (-> shared chrome).
  const n = LIMITS.sharedMinPages
  for (let i = 0; i < n; i++) {
    const k = `/blog/p${i}`
    pagesBefore[k] = page(k, { text: i < n - 1 ? ['own text', card] : ['own text'] })
    pagesAfter[k] = page(k, { text: ['own text', card] })
  }
  const before = buildManifest({ pages: pagesBefore })
  const after = buildManifest({ pages: pagesAfter })
  // The 5 untouched pages' own hashes moved (the card became shared) ...
  assert.notEqual(before.pages['/blog/p0'].c.text, after.pages['/blog/p0'].c.text)
  // ... but what they show is identical, so they are NOT updates (and p5, whose only change is a shared block, is not an own-content change either).
  const d = diffManifests(before, after)
  assert.deepEqual(d.submit.map((s) => s.key), [])
  assert.equal(d.notes.reclassified.length, n - 1)
  // A real edit to a page is still detected, whatever else moves.
  const edited = structuredClone(pagesAfter)
  edited['/blog/p0'].text = ['own text EDITED', card]
  assert.deepEqual(diffManifests(after, buildManifest({ pages: edited })).submit.map((s) => s.key), ['/blog/p0'])
  // A baseline saved before `full` existed keeps the old behaviour (nothing is silently dropped).
  const legacy = structuredClone(before)
  for (const p of Object.values(legacy.pages)) delete p.full
  assert.equal(diffManifests(legacy, after).submit.length, n - 1)
})
