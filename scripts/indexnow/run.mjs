/* The orchestrator: one pass of "what changed since the last successful submission, and tell IndexNow".
   Pure with respect to I/O it is handed (state object in, state object out; fetch/sleep/clock/log injected), so every scenario is unit-tested.

   Statuses:
     baseline-recorded  first ever run: fingerprints stored, NOTHING submitted (the site was submitted to Bing by hand; never re-send everything)
     no-changes         nothing meaningful changed
     submitted          URLs sent and accepted (HTTP 200/202: received, not indexed)
     partial            some URLs sent, some failed or were not live yet; those stay pending and are retried by the next run
     failed             nothing could be sent
     held               more URLs changed than LIMITS.maxAutoUrls (or more removals than LIMITS.maxAutoRemovals): nothing sent, state untouched, a person must approve
   EXCLUDED URLs (scripts/indexnow/exclusions.json, owner decision): never sent, never counted toward the large-batch limit, and their fingerprint DOES advance with the
   baseline, so an excluded page is not detected again and cannot make a later run fail, hold or retry.
     duplicate          this deployment id was already processed
     dry-run            would-be submission only, state untouched */

import { readInventory } from './inventory.mjs'
import { buildManifest } from './manifest.mjs'
import { diffManifests, summarize } from './diff.mjs'
import { submitUrls, normalizeUrls } from './client.mjs'
import { waitForLive, hasRealContent } from './live.mjs'
import { LIMITS } from './config.mjs'

export const emptyState = () => ({ version: 1, baseline: null, lastSubmitted: {}, history: [], processed: [] })

const keep = (arr, n) => arr.slice(-n)
const REMOVAL_REASONS = ['removed', 'redirected', 'deindexed', 'canonicalized']

/* Next baseline: the new build, except for pages whose notification did not go through (they keep their OLD entry so the next run detects the same change again). */
export function mergeBaseline(prev, next, revertKeys) {
  const pages = { ...next.pages }
  for (const k of revertKeys) {
    if (prev?.pages?.[k]) pages[k] = prev.pages[k]
    else delete pages[k]
  }
  return { ...next, pages }
}

export async function runIndexNow({
  distDir, vercelJson, state = emptyState(), sha = '', deployment = '', dryRun = false, approveLarge = false,
  sinceManifest = null, exclude = [], verifyLive = false, verifyTimeoutMs, fetchImpl, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = () => Date.now(), log = () => {},
}) {
  const at = new Date(now()).toISOString()
  const report = { at, sha, deployment, status: '', counts: {}, submit: [], excluded: [], submitted: [], failed: [], notLive: [], rejected: [], sharedOnly: [], responses: [] }
  const inv = readInventory(distDir, { vercelJson })
  const next = buildManifest(inv)
  const st = structuredClone(state)

  if (deployment && st.processed.includes(String(deployment))) {
    report.status = 'duplicate'
    log({ level: 'info', event: 'duplicate-deployment', deployment })
    return { state, report }
  }

  // An explicit reference build (manual run with since_ref) wins over the saved baseline: it is the owner saying "search engines last saw THIS version".
  const prev = sinceManifest ?? st.baseline?.manifest
  const record = (status, extra = {}) => {
    report.status = status
    st.history = keep([...st.history, { at, sha, deployment, status, submitted: report.submitted, failed: report.failed.map((f) => ({ url: f.url, outcome: f.outcome, status: f.status })), notLive: report.notLive.map((n) => ({ url: n.url, why: n.why })), responses: report.responses, ...extra }], 40)
    if (deployment) st.processed = keep([...st.processed, String(deployment)], 60)
  }

  if (!prev) {
    // First run: remember the site as it is. Eligibility for an initial submission is a decision for the owner (docs/indexnow.md).
    st.baseline = { sha, at, manifest: next }
    log({ level: 'info', event: 'baseline-recorded', pages: Object.keys(next.pages).length })
    if (dryRun) { report.status = 'dry-run'; report.note = 'would record the baseline only'; return { state, report } }
    record('baseline-recorded')
    return { state: st, report }
  }

  const d = diffManifests(prev, next)
  const excludedUrls = new Map(exclude.map((x) => (typeof x === 'string' ? [x, ''] : [x.url, x.reason ?? ''])))
  const submit = d.submit.filter((e) => !excludedUrls.has(e.url))
  report.excluded = d.submit.filter((e) => excludedUrls.has(e.url)).map((e) => ({ url: e.url, reason: excludedUrls.get(e.url), change: e.reason }))
  report.submit = submit
  report.counts = summarize(d)
  report.unchanged = d.notes.unchanged
  report.limit = LIMITS.maxAutoUrls
  report.approveLarge = Boolean(approveLarge)
  const removals = submit.filter((e) => REMOVAL_REASONS.includes(e.reason)).length
  report.removalLimit = LIMITS.maxAutoRemovals
  report.approvalReason = submit.length > LIMITS.maxAutoUrls ? 'total' : removals > LIMITS.maxAutoRemovals ? 'removals' : null
  report.approvalRequired = report.approvalReason !== null
  report.sharedOnly = d.notes.sharedOnly
  report.reclassified = d.notes.reclassified
  log({ level: 'info', event: 'diff', candidates: submit.length, excluded: report.excluded.length, byReason: report.counts, sharedOnlyPages: d.notes.sharedOnly.length, reclassifiedPages: d.notes.reclassified.length })

  if (!submit.length) {
    if (dryRun) { report.status = 'dry-run'; return { state, report } }
    st.baseline = { sha, at, manifest: next }
    record('no-changes')
    return { state: st, report }
  }

  if (report.approvalRequired && !approveLarge) {
    report.status = 'held'
    report.note = report.approvalReason === 'removals'
      ? `${removals} URLs were deleted, redirected or de-indexed (limit ${LIMITS.maxAutoRemovals}). That is unexpected after a normal publication. Nothing was sent; the baseline was not advanced. Check the deployment, then re-run with approve_large if it is intended.`
      : `${submit.length} URLs changed (limit ${LIMITS.maxAutoUrls}). Nothing was sent; the baseline was not advanced. Review the list, then re-run with approve_large.`
    log({ level: 'error', event: 'held', count: submit.length, limit: LIMITS.maxAutoUrls, removals, reason: report.approvalReason })
    return { state, report }
  }

  // 0. Only pages that carry real content (an empty application root or a metadata-only page is never announced; it stays pending until it is fixed).
  const retiredReasons = ['removed', 'redirected', 'deindexed', 'canonicalized']
  const hollow = submit.filter((e) => !retiredReasons.includes(e.reason) && inv.pages[e.key] && !hasRealContent(inv.pages[e.key]))
  for (const e of hollow) log({ level: 'error', event: 'no-real-content', url: e.url })
  let toSend = submit.filter((e) => !hollow.includes(e))
  report.notLive = hollow.map((e) => ({ ...e, why: 'the built page has no real content (empty application root or metadata only)' }))

  // 1. Only what production really serves.
  if (verifyLive) {
    const w = await waitForLive(toSend, inv.pages, { fetchImpl, sleep, log, ...(verifyTimeoutMs !== undefined ? { timeoutMs: verifyTimeoutMs } : {}) })
    toSend = w.ready
    report.notLive = [...report.notLive, ...w.notReady]
    for (const n of w.notReady) log({ level: 'warn', event: 'not-live', url: n.url, why: n.why })
  }

  // 2. Debounce: the same URL is not re-sent within 5 minutes of its last notification.
  const wait = Math.max(0, ...toSend.map((e) => (st.lastSubmitted[e.url] ? Date.parse(st.lastSubmitted[e.url]) + LIMITS.debounceMs - now() : 0)))
  if (wait > 0 && !dryRun) { log({ level: 'info', event: 'debounce', waitMs: wait }); await sleep(wait) }

  const res = await submitUrls(toSend.map((e) => e.url), { dryRun, log, fetchImpl, sleep })
  report.rejected = res.rejected
  report.responses = res.batches.map((b) => ({ urls: b.urls.length, status: b.status ?? null, outcome: b.outcome, attempts: b.attempts ?? 0 }))

  if (dryRun) {
    report.status = 'dry-run'
    report.wouldSubmit = res.wouldSubmit ?? []
    return { state, report }
  }

  report.submitted = res.submitted
  report.accepted = res.batches.filter((b) => b.status === 202).flatMap((b) => b.urls)
  report.failed = res.failed
  const okUrls = new Set(res.submitted)
  const rejectedUrls = new Set(res.rejected.map((r) => r.url))
  const revert = new Set()
  for (const e of submit) {
    if (okUrls.has(e.url)) continue
    if (rejectedUrls.has(e.url)) continue // can never be sent (failed validation) or was a duplicate: retrying would loop forever
    revert.add(e.key)
  }
  // Anything an entry shares a key with must stay pending as a whole.
  for (const e of submit) if (revert.has(e.key)) okUrls.delete(e.url)
  for (const u of okUrls) st.lastSubmitted[u] = at
  for (const [u, t] of Object.entries(st.lastSubmitted)) if (now() - Date.parse(t) > 7 * 864e5) delete st.lastSubmitted[u]

  st.baseline = { sha, at, manifest: mergeBaseline(prev, next, revert) }
  report.pendingKeys = [...revert]
  report.pending = submit.filter((e) => revert.has(e.key)).map((e) => ({ url: e.url, why: report.notLive.find((n) => n.url === e.url)?.why ?? report.failed.find((f) => f.url === e.url)?.outcome ?? 'pending' }))
  const status = !res.submitted.length ? 'failed' : revert.size ? 'partial' : 'submitted'
  record(status)
  return { state: st, report }
}

/* Manual submission of specific URLs: validated like any other; recorded in the history. */
export async function submitManual(urls, { state = emptyState(), distDir, vercelJson, force = false, dryRun = false, fetchImpl, sleep, now = () => Date.now(), log = () => {} } = {}) {
  const at = new Date(now()).toISOString()
  const { valid, rejected } = normalizeUrls(urls)
  let eligible = valid
  const ineligible = []
  if (distDir && !force) {
    const inv = readInventory(distDir, { vercelJson })
    const indexable = new Set(Object.values(inv.pages).filter((p) => p.kind === 'indexable').map((p) => p.url))
    const retired = new Set(Object.values(state.baseline?.manifest?.pages ?? {}).filter((p) => p.kind === 'indexable').map((p) => p.url))
    eligible = valid.filter((u) => {
      const ok = indexable.has(u) || retired.has(u)
      if (!ok) ineligible.push({ url: u, reason: 'not an indexable canonical page of this build (use force to override)' })
      return ok
    })
  }
  const res = await submitUrls(eligible, { dryRun, log, fetchImpl, sleep })
  const st = structuredClone(state)
  if (!dryRun) {
    for (const u of res.submitted) st.lastSubmitted[u] = at
    st.history = keep([...st.history, { at, sha: '', deployment: '', status: res.ok ? 'manual-submitted' : 'manual-failed', submitted: res.submitted, failed: res.failed, responses: res.batches.map((b) => ({ urls: b.urls.length, status: b.status ?? null, outcome: b.outcome, attempts: b.attempts ?? 0 })) }], 40)
  }
  return { state: dryRun ? state : st, result: { ...res, rejected: [...rejected, ...ineligible] } }
}

const CHANGE_LABEL = { new: 'New', updated: 'Updated', removed: 'Deleted (404/410)', redirected: 'Deleted (permanent redirect)', deindexed: 'Deleted (now noindex)', canonicalized: 'Deleted (canonical moved)' }

export function formatReport(r) {
  const lines = [`### IndexNow — ${r.status}`, '']
  if (r.note) lines.push(r.note, '')
  lines.push(`Deployment commit \`${(r.sha || '').slice(0, 7) || 'n/a'}\` · ${r.at}`, '')
  const submit = r.submit ?? []
  const ok = new Set(r.submitted ?? []), bad = new Map((r.failed ?? []).map((f) => [f.url, f])), nl = new Map((r.notLive ?? []).map((n) => [n.url, n.why]))
  const bucket = (reasons) => submit.filter((s) => reasons.includes(s.reason))
  if (r.approvalRequired !== undefined) lines.push(`Manual approval: ${r.approvalRequired ? (r.approvalReason === 'removals' ? (r.approveLarge ? `required (more than ${r.removalLimit} deleted/redirected/de-indexed URLs) and GIVEN with approve_large` : `REQUIRED (more than ${r.removalLimit} deleted/redirected/de-indexed URLs); nothing was sent`) : r.approveLarge ? `required (${submit.length} URLs > ${r.limit}) and GIVEN with approve_large` : `REQUIRED (${submit.length} URLs > ${r.limit}); nothing was sent`) : `not required (${submit.length} URL${submit.length === 1 ? '' : 's'}, automatic limit ${r.limit})`}`, '')
  const groups = [['Newly discovered URLs', ['new']], ['Updated URLs', ['updated']], ['Deleted URLs', ['removed', 'redirected', 'deindexed', 'canonicalized']]]
  for (const [title, reasons] of groups) {
    const g = bucket(reasons)
    if (!g.length) continue
    lines.push(`**${title} (${g.length})**`, '', '| URL | Change | Result |', '|---|---|---|')
    for (const s of g) {
      const res = r.status === 'dry-run' ? 'dry run (not sent)' : r.status === 'held' ? 'held' : ok.has(s.url) ? (r.accepted?.includes(s.url) ? 'received, key validation pending (HTTP 202)' : 'received by IndexNow (HTTP 200)') : bad.has(s.url) ? `failed (${bad.get(s.url).outcome})` : nl.has(s.url) ? `not live/eligible yet: ${nl.get(s.url)}` : 'pending'
      lines.push(`| ${s.url} | ${CHANGE_LABEL[s.reason] ?? s.reason}${s.components ? ` (${s.components.join(', ')})` : ''} | ${res} |`)
    }
    lines.push('')
  }
  const n = (a) => a?.length ?? 0
  lines.push('**Summary**', '', `- Successfully submitted: ${n(r.submitted) - n(r.accepted)}`, `- Submitted, awaiting key validation (HTTP 202): ${n(r.accepted)}`, `- Skipped, unchanged: ${r.unchanged ?? 0}`, `- Invalid (rejected before sending): ${n(r.rejected)}`, `- Failed submissions: ${n(r.failed)}`, `- Remaining pending (retried automatically by the next run): ${n(r.pending)}`, `- Excluded by the owner: ${n(r.excluded)}`, '')
  if (r.responses?.length) lines.push('API responses: ' + r.responses.map((x) => `${x.status ?? 'n/a'} ${x.outcome} (${x.urls} URL${x.urls === 1 ? '' : 's'}, ${x.attempts} attempt${x.attempts === 1 ? '' : 's'})`).join('; '), '')
  else lines.push('API responses: none (no request was made)', '')
  if (r.pending?.length) lines.push('Pending: ' + r.pending.map((x) => `${x.url} (${x.why})`).join('; '), '')
  if (r.excluded?.length) lines.push(`Excluded by the owner (not sent, not counted, baseline advanced): ${r.excluded.map((x) => `${x.url}${x.reason ? ` (${x.reason})` : ''}`).join('; ')}`, '')
  if (r.reclassified?.length) lines.push(`${r.reclassified.length} page(s) were not submitted: their content is identical, only the shared-block classification moved because other pages changed.`, '')
  if (r.sharedOnly?.length) lines.push(`Shared-component changes on ${r.sharedOnly.length} page(s) were not submitted (no page-specific change).`, '')
  if (n(r.rejected)) lines.push('Invalid: ' + r.rejected.map((x) => `${x.url} (${x.reason})`).join('; '), '')
  lines.push('_HTTP 200/202 means IndexNow received the URL. It does not mean the page was crawled, indexed or ranked._')
  return lines.join('\n')
}
