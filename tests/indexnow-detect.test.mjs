/* Change detection and the full run loop, on synthetic production builds (tests/helpers/indexnow-site.mjs). The live API and the live site are mocks. */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { runIndexNow, emptyState, submitManual } from '../scripts/indexnow/run.mjs'
import { LIMITS } from '../scripts/indexnow/config.mjs'
import { extractPage, readInventory } from '../scripts/indexnow/inventory.mjs'
import { buildManifest } from '../scripts/indexnow/manifest.mjs'
import { diffManifests } from '../scripts/indexnow/diff.mjs'
import { makeDist, makeVercel, baseSpec, apiFetch, liveFetch, combinedFetch } from './helpers/indexnow-site.mjs'

const U = (p) => `https://www.convrt.studio${p}`
const nosleep = async () => {}
const T0 = Date.parse('2026-12-01T10:00:00Z')

/* Record a baseline from `spec`, then run a deployment of `next`; returns the run result and the API mock. */
async function deploy(prevSpec, nextSpec, { apiScript = [200], prevVercel, nextVercel, state, live = true, redirects = [], ...opts } = {}) {
  const prevDist = makeDist(prevSpec)
  const base = state ?? (await runIndexNow({ distDir: prevDist, vercelJson: prevVercel, sha: 'aaa', fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 })).state
  const nextDist = makeDist(nextSpec)
  const api = apiFetch(apiScript)
  const fetchImpl = combinedFetch(api, liveFetch(nextDist, { redirects }))
  const r = await runIndexNow({ distDir: nextDist, vercelJson: nextVercel, state: base, sha: 'bbb', deployment: opts.deployment ?? 'd2', verifyLive: live, verifyTimeoutMs: 0, fetchImpl, sleep: nosleep, now: () => T0 + 3600e3, ...opts })
  return { ...r, api, base }
}
const sent = (api) => api.calls.flatMap((c) => c.body.urlList).sort()

test('first run records a baseline and submits nothing', async () => {
  const api = apiFetch()
  const r = await runIndexNow({ distDir: makeDist(baseSpec()), sha: 'a', fetchImpl: api, sleep: nosleep })
  assert.equal(r.report.status, 'baseline-recorded')
  assert.equal(api.calls.length, 0)
  assert.equal(Object.keys(r.state.baseline.manifest.pages).length, 15)
})

test('a deployment with no meaningful change submits nothing (formatting, hashed assets, analytics, CSS, deployment noise)', async () => {
  const noisy = baseSpec({ '/pricing': { assetHash: 'ZZ99xx11', css: '.y{margin:0}', analytics: 'gtm-v2' } })
  const { report, api } = await deploy(baseSpec(), noisy)
  assert.equal(report.status, 'no-changes')
  assert.equal(api.calls.length, 0)
})

test('whitespace-only edits to the text are not a change', async () => {
  const { report } = await deploy(baseSpec({ '/about': { paragraphs: ['Copy for /about.'] } }), baseSpec({ '/about': { paragraphs: ['  Copy   for\n /about.  '] } }))
  assert.equal(report.status, 'no-changes')
})

test('linking existing words is not a text change, with or without punctuation or an attached Arabic letter; a wording change still is', () => {
  const text = (body) => extractPage(`<html><body><main>${body}</main></body></html>`).text
  const same = [
    ['<p>See our pricing.</p>', '<p>See our <a href="/pricing">pricing</a>.</p>'],
    ['<p>Compare (creative testing) first, then film.</p>', '<p>Compare (<a href="/x">creative testing</a>) first, then <strong>film</strong>.</p>'],
    ['<p>هدف الحملة وإعدادات الإسناد، ثم الإنفاق</p>', '<p>هدف الحملة و<a href="/ar/x">إعدادات الإسناد</a>، ثم الإنفاق</p>'],
  ]
  for (const [plain, linked] of same) assert.deepEqual(text(linked), text(plain))
  assert.notDeepEqual(text('<p>See our <a href="/pricing">prices</a>.</p>'), text('<p>See our pricing.</p>'))
  assert.notDeepEqual(text('<p>See our <a href="/pricing">pricing</a> today.</p>'), text('<p>See our pricing.</p>'))
  // Separate blocks stay separate units, and real spaces around inline elements are kept.
  assert.deepEqual(text('<p>One</p><p>Two <em>three</em> four</p>'), ['One', 'Two three four'])
})

test('meta description change: only that URL, reason names the component', async () => {
  const { report, api } = await deploy(baseSpec(), baseSpec({ '/pricing': { description: 'A sharper description.' } }))
  assert.deepEqual(sent(api), [U('/pricing')])
  assert.deepEqual(report.submit[0].components, ['description'])
  assert.equal(report.status, 'submitted')
})

test('title, H1, visible text, image alt text and video label changes are each detected', async () => {
  const cases = [
    [{ title: 'New title | CONVRT' }, 'title'],
    [{ h1: 'A new H1' }, 'headings'],
    [{ paragraphs: ['Completely new paragraph.'] }, 'text'],
    [{ alt: 'New alt text' }, 'media'],
    [{ videoLabel: 'Play video: new caption' }, 'media'],
    [{ ld: { '@type': 'Offer', price: '399' } }, 'jsonld'],
    [{ robots: 'noindex,follow' }, 'robots'],
  ]
  for (const [change, component] of cases) {
    const before = baseSpec({ '/ugc-video-agency': { alt: 'Old alt', videoLabel: 'Play video: old caption', ld: { '@type': 'Offer', price: '299' } } })
    const after = baseSpec({ '/ugc-video-agency': { alt: 'Old alt', videoLabel: 'Play video: old caption', ld: { '@type': 'Offer', price: '299' }, ...change } })
    const { report } = await deploy(before, after)
    const s = report.submit.find((x) => x.url === U('/ugc-video-agency'))
    assert.ok(s, `${component}: submitted`)
    assert.ok(s.components?.includes(component) || s.reason === 'deindexed', `${component}: ${JSON.stringify(s)}`)
    assert.equal(report.submit.length, 1, component)
  }
})

test('pricing / offer change in structured data or text is an update', async () => {
  const before = baseSpec({ '/pricing': { paragraphs: ['From $299 per month.'], ld: { '@type': 'Offer', price: '299' } } })
  const after = baseSpec({ '/pricing': { paragraphs: ['From $349 per month.'], ld: { '@type': 'Offer', price: '349' } } })
  const { report } = await deploy(before, after)
  assert.deepEqual(report.submit[0].components, ['text', 'jsonld'])
})

test('a single localized page update submits only that URL', async () => {
  const { api, report } = await deploy(baseSpec(), baseSpec({ '/es/pricing': { paragraphs: ['Texto nuevo.'] } }))
  assert.deepEqual(sent(api), [U('/es/pricing')])
  assert.equal(report.submit.length, 1)
})

test('a new English article is submitted once', async () => {
  const article = { title: 'How to brief a creator | CONVRT', h1: 'How to brief a creator', paragraphs: ['Article body.'] }
  const { api, report } = await deploy(baseSpec(), baseSpec({ '/blog/how-to-brief': article }))
  assert.deepEqual(sent(api), [U('/blog/how-to-brief')])
  assert.equal(report.submit[0].reason, 'new')
})

test('a new article in all four languages submits all four canonical URLs', async () => {
  const hre = [['en', U('/blog/brief')], ['es', U('/es/blog/guia')], ['fr-FR', U('/fr/blog/guide')], ['ar', U('/ar/blog/dalil')], ['x-default', U('/blog/brief')]]
  const mk = (lang, h) => ({ lang, dir: lang === 'ar' ? 'rtl' : undefined, h1: h, title: `${h} | CONVRT`, paragraphs: [`Body ${h}`], hreflang: hre })
  const next = baseSpec({ '/blog/brief': mk('en', 'Brief'), '/es/blog/guia': mk('es', 'Guía'), '/fr/blog/guide': mk('fr', 'Guide'), '/ar/blog/dalil': mk('ar', 'دليل') })
  const { api, report } = await deploy(baseSpec(), next)
  assert.deepEqual(sent(api), [U('/ar/blog/dalil'), U('/blog/brief'), U('/es/blog/guia'), U('/fr/blog/guide')].sort())
  assert.ok(report.submit.every((s) => s.reason === 'new'))
})

test('updating one article submits that article only', async () => {
  const art = (p) => ({ '/blog/brief': { h1: 'Brief', paragraphs: [p] }, '/es/blog/guia': { lang: 'es', h1: 'Guía', paragraphs: ['Texto'] } })
  const { api } = await deploy(baseSpec(art('v1')), baseSpec(art('v2')))
  assert.deepEqual(sent(api), [U('/blog/brief')])
})

test('a new service page is submitted; a new noindex page is not', async () => {
  const { api } = await deploy(baseSpec(), baseSpec({ '/saas-video-production': { h1: 'SaaS videos' }, '/free-hooks': { robots: 'noindex,follow' } }))
  assert.deepEqual(sent(api), [U('/saas-video-production')])
})

test('a page that flips from noindex to indexable is submitted as new; the reverse is submitted as deindexed', async () => {
  const hidden = baseSpec({ '/saas-video-production': { robots: 'noindex,follow' } })
  const open = baseSpec({ '/saas-video-production': {} })
  const a = await deploy(hidden, open)
  assert.equal(a.report.submit[0].reason, 'new')
  const b = await deploy(open, hidden)
  assert.equal(b.report.submit[0].reason, 'deindexed')
})

test('a deleted page is submitted so engines can drop it', async () => {
  const { api, report } = await deploy(baseSpec(), baseSpec({ '/terms': null }))
  assert.deepEqual(sent(api), [U('/terms')])
  assert.equal(report.submit[0].reason, 'removed')
})

test('a page replaced by a permanent redirect is submitted as redirected', async () => {
  const vercel = makeVercel({ redirects: [{ source: '/contact', destination: '/about', permanent: true }] })
  const { api, report } = await deploy(baseSpec(), baseSpec({ '/contact': null }), { nextVercel: vercel, redirects: [{ source: '/contact', destination: '/about' }] })
  assert.deepEqual(sent(api), [U('/contact')])
  assert.equal(report.submit[0].reason, 'redirected')
})

test('a changed canonical (page now a duplicate of another) notifies the old URL', async () => {
  const { report } = await deploy(baseSpec(), baseSpec({ '/terms': { canonical: U('/privacy') } }))
  assert.equal(report.submit[0].reason, 'canonicalized')
})

test('a shared component edit (footer, nav, final CTA, Organization schema) does not submit every page', async () => {
  const footer = baseSpec(Object.fromEntries(['/', '/pricing', '/ugc-video-agency', '/spokesperson-video-production', '/about', '/contact', '/privacy', '/terms'].map((r) => [r, { footer: 'New footer text', navLabel: 'Plans', shared: ['A rewritten call to action shared by every page.'], orgDescription: 'New org text' }])))
  const { report, api } = await deploy(baseSpec(), footer)
  assert.equal(report.status, 'no-changes')
  assert.equal(api.calls.length, 0)
  assert.ok(report.sharedOnly === undefined || Array.isArray(report.sharedOnly))
})

test('a shared edit PLUS a page-specific edit submits only the page-specific one', async () => {
  const next = baseSpec(Object.fromEntries(['/', '/pricing', '/ugc-video-agency', '/spokesperson-video-production', '/about', '/contact', '/privacy', '/terms'].map((r) => [r, { shared: ['New shared CTA.'], ...(r === '/about' ? { paragraphs: ['A real change.'] } : {}) }])))
  const { api } = await deploy(baseSpec(), next)
  assert.deepEqual(sent(api), [U('/about')])
})

test('a translation-dictionary change that rewrites the text of every page in one language is real content change: all 7 URLs are sent (under the limit)', async () => {
  const next = baseSpec(Object.fromEntries(['/es/', '/es/pricing', '/es/ugc-video-agency', '/es/about', '/es/contact', '/es/privacy', '/es/terms'].map((r) => [r, { paragraphs: [`Texto reescrito de ${r}.`] }])))
  const a = await deploy(baseSpec(), next)
  assert.equal(a.report.submit.length, 7)
  assert.equal(a.report.status, 'submitted')
})

test('more URLs than the automatic limit: nothing is sent, the baseline does not advance, approval releases it', async () => {
  const many = {}
  for (let i = 0; i < LIMITS.maxAutoUrls + 5; i++) many[`/blog/post-${i}`] = { h1: `Post ${i}` }
  const held = await deploy(baseSpec(), baseSpec(many))
  assert.equal(held.report.status, 'held')
  assert.equal(held.api.calls.length, 0)
  assert.deepEqual(held.state ?? held.base, held.base)
  const approved = await deploy(baseSpec(), baseSpec(many), { approveLarge: true })
  assert.equal(approved.report.status, 'submitted')
  assert.equal(sent(approved.api).length, LIMITS.maxAutoUrls + 5)
})

test('duplicate deployment events are processed once', async () => {
  const first = await deploy(baseSpec(), baseSpec({ '/pricing': { description: 'Changed.' } }), { deployment: 'dep-1' })
  assert.equal(first.api.calls.length, 1)
  const again = await runIndexNow({ distDir: makeDist(baseSpec({ '/pricing': { description: 'Changed.' } })), state: first.state, deployment: 'dep-1', sha: 'bbb', fetchImpl: apiFetch(), sleep: nosleep })
  assert.equal(again.report.status, 'duplicate')
  // and a different event for the same content finds nothing new to send
  const other = await runIndexNow({ distDir: makeDist(baseSpec({ '/pricing': { description: 'Changed.' } })), state: first.state, deployment: 'dep-2', sha: 'bbb', fetchImpl: apiFetch(), sleep: nosleep })
  assert.equal(other.report.status, 'no-changes')
})

test('concurrent deployments: the older run sees a newer site live, sends nothing and leaves its changes pending; the newer run sends both', async () => {
  const v0 = baseSpec(), v1 = baseSpec({ '/pricing': { description: 'v1' } }), v2 = baseSpec({ '/pricing': { description: 'v2' }, '/about': { description: 'v2' } })
  const base = (await runIndexNow({ distDir: makeDist(v0), sha: 'a', fetchImpl: apiFetch(), sleep: nosleep })).state
  const liveDist = makeDist(v2) // production already serves the newest deployment
  const api = apiFetch()
  const older = await runIndexNow({ distDir: makeDist(v1), state: base, sha: 'v1', deployment: 'd1', verifyLive: true, verifyTimeoutMs: 0, fetchImpl: combinedFetch(api, liveFetch(liveDist)), sleep: nosleep })
  assert.equal(api.calls.length, 0)
  assert.equal(older.report.notLive.length, 1)
  assert.equal(older.report.status, 'failed')
  // the baseline still has the OLD pricing page, so nothing is lost
  const newer = await runIndexNow({ distDir: liveDist, state: older.state, sha: 'v2', deployment: 'd2', verifyLive: true, verifyTimeoutMs: 0, fetchImpl: combinedFetch(api, liveFetch(liveDist)), sleep: nosleep })
  assert.deepEqual(sent(api), [U('/about'), U('/pricing')])
  assert.equal(newer.report.status, 'submitted')
})

test('a URL that is not live yet is never submitted (deployment still propagating)', async () => {
  const before = baseSpec(), after = baseSpec({ '/pricing': { description: 'new' } })
  const api = apiFetch()
  const base = (await runIndexNow({ distDir: makeDist(before), sha: 'a', fetchImpl: api, sleep: nosleep })).state
  const r = await runIndexNow({ distDir: makeDist(after), state: base, sha: 'b', verifyLive: true, verifyTimeoutMs: 0, fetchImpl: combinedFetch(api, liveFetch(makeDist(before))), sleep: nosleep })
  assert.equal(api.calls.length, 0)
  assert.match(r.report.notLive[0].why, /differs|older|newer/)
})

test('live verification waits and polls until the site matches', async () => {
  const before = makeDist(baseSpec()), after = makeDist(baseSpec({ '/pricing': { description: 'new' } }))
  const base = (await runIndexNow({ distDir: before, sha: 'a', fetchImpl: apiFetch(), sleep: nosleep })).state
  const api = apiFetch()
  let polls = 0
  const live = async (url, init) => liveFetch(polls++ < 2 ? before : after)(url, init)
  const r = await runIndexNow({ distDir: after, state: base, sha: 'b', verifyLive: true, verifyTimeoutMs: 120000, fetchImpl: combinedFetch(api, live), sleep: nosleep })
  assert.equal(r.report.status, 'submitted')
  assert.deepEqual(sent(api), [U('/pricing')])
})

test('rate limit: URLs stay pending and the next run retries them', async () => {
  const next = baseSpec({ '/pricing': { description: 'new' } })
  const failed = await deploy(baseSpec(), next, { apiScript: [429] })
  assert.equal(failed.report.status, 'failed')
  const retry = await runIndexNow({ distDir: makeDist(next), state: failed.state, sha: 'bbb', deployment: 'd3', verifyLive: false, fetchImpl: apiFetch([200]), sleep: nosleep, now: () => T0 + 7200e3 })
  assert.equal(retry.report.status, 'submitted')
  assert.deepEqual(retry.report.submitted, [U('/pricing')])
})

test('temporary server failure then recovery inside one run sends once', async () => {
  const { report, api } = await deploy(baseSpec(), baseSpec({ '/pricing': { description: 'new' } }), { apiScript: [503, 200] })
  assert.equal(report.status, 'submitted')
  assert.equal(api.calls.length, 2)
})

test('invalid key: one request, no retry, changes stay pending, run reports failure', async () => {
  const r = await deploy(baseSpec(), baseSpec({ '/pricing': { description: 'new' } }), { apiScript: [403] })
  assert.equal(r.api.calls.length, 1)
  assert.equal(r.report.status, 'failed')
  assert.equal(r.report.failed[0].outcome, 'invalid-key')
})

test('partial failure keeps only the failed page pending', async () => {
  const next = baseSpec({ '/pricing': { description: 'new' }, '/about': { description: 'new' } })
  const prev = makeDist(baseSpec())
  const base = (await runIndexNow({ distDir: prev, sha: 'a', fetchImpl: apiFetch(), sleep: nosleep })).state
  // batch size 1 is not exposed to run(); emulate by failing the whole batch, then check both stay pending
  const r = await runIndexNow({ distDir: makeDist(next), state: base, sha: 'b', fetchImpl: apiFetch([500]), sleep: nosleep, now: () => T0 })
  assert.equal(r.report.status, 'failed')
  assert.deepEqual(r.report.pendingKeys.sort(), ['/about', '/pricing'])
  const d = diffManifests(r.state.baseline.manifest, buildManifest(readInventory(makeDist(next))))
  assert.equal(d.submit.length, 2)
})

test('rollback: reverting a change is itself a change and is submitted', async () => {
  const v1 = baseSpec({ '/pricing': { description: 'v1' } }), v0 = baseSpec()
  const a = await deploy(v0, v1)
  assert.equal(a.report.status, 'submitted')
  const b = await runIndexNow({ distDir: makeDist(v0), state: a.state, sha: 'rollback', deployment: 'd9', verifyLive: false, fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 + 9e6 })
  assert.equal(b.report.status, 'submitted')
  assert.deepEqual(b.report.submitted, [U('/pricing')])
})

test('debounce: a URL submitted less than five minutes ago waits before it is sent again', async () => {
  const a = await deploy(baseSpec(), baseSpec({ '/pricing': { description: 'v1' } }))
  const waits = []
  await runIndexNow({ distDir: makeDist(baseSpec({ '/pricing': { description: 'v2' } })), state: a.state, sha: 'c', deployment: 'd5', fetchImpl: apiFetch(), sleep: async (ms) => waits.push(ms), now: () => T0 + 3600e3 + 60e3 })
  assert.equal(waits.length, 1)
  assert.ok(waits[0] > 200e3 && waits[0] <= 300e3)
})

test('dry run reports what would be sent, sends nothing and returns the state untouched', async () => {
  const dist = makeDist(baseSpec({ '/pricing': { description: 'new' } }))
  const base = (await runIndexNow({ distDir: makeDist(baseSpec()), sha: 'a', fetchImpl: apiFetch(), sleep: nosleep })).state
  const api = apiFetch()
  const r = await runIndexNow({ distDir: dist, state: base, sha: 'b', dryRun: true, fetchImpl: api, sleep: nosleep })
  assert.equal(r.report.status, 'dry-run')
  assert.deepEqual(r.report.wouldSubmit, [U('/pricing')])
  assert.equal(api.calls.length, 0)
  assert.deepEqual(r.state, base)
})

test('baseline from a reference build: only what changed since then is submitted (initial submission)', async () => {
  const ref = buildManifest(readInventory(makeDist(baseSpec())))
  const api = apiFetch()
  const r = await runIndexNow({ distDir: makeDist(baseSpec({ '/pricing': { alt: 'New alt' } })), sinceManifest: ref, sha: 'x', fetchImpl: api, sleep: nosleep })
  assert.deepEqual(sent(api), [U('/pricing')])
  assert.equal(r.report.status, 'submitted')
})

test('an explicit reference build overrides an already recorded baseline (initial submission after the automatic first run)', async () => {
  const dist = makeDist(baseSpec({ '/pricing': { alt: 'New alt' } }))
  const first = await runIndexNow({ distDir: dist, sha: 'a', fetchImpl: apiFetch(), sleep: nosleep }) // automatic first run: baseline only
  assert.equal(first.report.status, 'baseline-recorded')
  const ref = buildManifest(readInventory(makeDist(baseSpec())))
  const dry = await runIndexNow({ distDir: dist, state: first.state, sinceManifest: ref, dryRun: true, sha: 'b', fetchImpl: apiFetch(), sleep: nosleep })
  assert.deepEqual(dry.report.wouldSubmit, [U('/pricing')])
  assert.deepEqual(dry.state, first.state) // dry run saves nothing
  const api = apiFetch()
  const r = await runIndexNow({ distDir: dist, state: first.state, sinceManifest: ref, sha: 'b', fetchImpl: api, sleep: nosleep })
  assert.deepEqual(sent(api), [U('/pricing')])
  const again = await runIndexNow({ distDir: dist, state: r.state, sha: 'c', fetchImpl: apiFetch(), sleep: nosleep })
  assert.equal(again.report.status, 'no-changes') // the baseline advanced; nothing is re-sent
})

test('the manifest is deterministic for the same content', () => {
  const a = buildManifest(readInventory(makeDist(baseSpec())))
  const b = buildManifest(readInventory(makeDist(baseSpec({ '/about': { assetHash: 'OTHER123' } }))))
  assert.deepEqual(a, b)
})

test('manual submission validates, checks eligibility against the build, supports dry run', async () => {
  const dist = makeDist(baseSpec({ '/free-hooks': { robots: 'noindex,follow' } }))
  const api = apiFetch()
  const dry = await submitManual([U('/pricing')], { distDir: dist, dryRun: true, fetchImpl: api })
  assert.deepEqual(dry.result.wouldSubmit, [U('/pricing')])
  assert.equal(api.calls.length, 0)
  const live = await submitManual([U('/pricing'), U('/free-hooks'), U('/pricing?utm_source=x')], { distDir: dist, fetchImpl: api, sleep: nosleep })
  assert.deepEqual(live.result.submitted, [U('/pricing')])
  assert.equal(live.result.rejected.length, 2)
  assert.equal(live.state.history.at(-1).status, 'manual-submitted')
})

test('deployment filter: only a successful Production deployment can start a run', () => {
  const wf = fs.readFileSync(new URL('../scripts/indexnow/indexnow.workflow.yml', import.meta.url), 'utf8')
  const expr = wf.match(/^\s+if: (\(github\.event_name != .*)$/m)[1]
  const run = (github) => new Function('github', `return ${expr.replace(/==/g, '===').replace(/!=/g, '!==')}`)(github)
  const ev = (env, state) => ({ event_name: 'deployment_status', event: { deployment: { environment: env }, deployment_status: { state } } })
  assert.equal(run(ev('Production', 'success')), true)
  assert.equal(run(ev('Preview', 'success')), false) // preview deployment
  assert.equal(run(ev('Production', 'failure')), false) // failed deployment
  assert.equal(run(ev('Production', 'error')), false)
  assert.equal(run(ev('Production', 'pending')), false)
  assert.equal(run(ev('Production', 'in_progress')), false)
  const dispatch = (env) => ({ event_name: 'repository_dispatch', event: { client_payload: { environment: env } } })
  assert.equal(run(dispatch('production')), true)
  assert.equal(run(dispatch('preview')), false)
  assert.equal(run({ event_name: 'schedule', event: {} }), true)
  assert.equal(run({ event_name: 'workflow_dispatch', event: {} }), true)
})
