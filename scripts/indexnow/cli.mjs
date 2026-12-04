#!/usr/bin/env node
/* IndexNow command line (docs/indexnow.md).

   node scripts/indexnow/cli.mjs run [--dist dist] [--state state.json] [--sha SHA] [--deployment ID] [--verify-live] [--dry-run]
                                      [--approve-large] [--since-manifest file] [--report report.md]
   node scripts/indexnow/cli.mjs submit-url <url> [<url>...] [--dry-run] [--force] [--state state.json] [--dist dist]
   node scripts/indexnow/cli.mjs verify-key [--base https://www.convrt.studio]
   node scripts/indexnow/cli.mjs manifest [--dist dist] --out manifest.json
   node scripts/indexnow/cli.mjs reconcile [--dist dist]
   node scripts/indexnow/cli.mjs eligible [--dist dist]            (the canonical indexable URLs, one per line)

   Exit codes: 0 done / nothing to do · 1 submission failed (state saved; the next run retries) · 2 bad usage · 3 held for approval (too many URLs)
               · 4 the outdated baseline could not be rebuilt for comparison (nothing sent, state untouched, retried by the next run) */

import fs from 'node:fs'
import path from 'node:path'
import { runIndexNow, submitManual, emptyState, formatReport } from './run.mjs'
import { readInventory, readSitemaps, urlKey } from './inventory.mjs'
import { buildManifest } from './manifest.mjs'
import { baselineIsOutdated, buildReferenceManifest } from './reference.mjs'
import { verifyKeyFile } from './client.mjs'
import { SITE_URL, KEY_LOCATION } from './config.mjs'

const argv = process.argv.slice(2)
const cmd = argv.shift()
const flags = {}
const positional = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a.startsWith('--')) {
    const k = a.slice(2)
    const v = argv[i + 1] && !argv[i + 1].startsWith('--') && !['dry-run', 'verify-live', 'approve-large', 'force'].includes(k) ? argv[++i] : true
    flags[k] = v
  } else positional.push(a)
}

const dist = flags.dist ?? 'dist'
const vercelJson = flags.vercel ?? 'vercel.json'
const log = (e) => {
  const { level = 'info', event, ...rest } = e
  console.log(`[indexnow] ${level.toUpperCase()} ${event} ${Object.entries(rest).map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' ')}`)
}
const readJson = (f) => (f && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null)
const writeJson = (f, o) => { fs.mkdirSync(path.dirname(path.resolve(f)), { recursive: true }); fs.writeFileSync(f, `${JSON.stringify(o)}\n`) }
/* URLs the owner decided never to send (scripts/indexnow/exclusions.json: [{ url, reason }]). Read on every run, so no workflow change is needed to add or remove one. */
const loadExclusions = (file) => {
  const f = file ?? new URL('./exclusions.json', import.meta.url).pathname
  const list = readJson(f)?.urls ?? []
  return list.filter((x) => x && typeof x.url === 'string')
}
const stateFile = flags.state
const loadState = () => readJson(stateFile) ?? emptyState()

async function main() {
  if (cmd === 'run') {
    if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error(`No build at ${dist}/ — run "npm run build" first.`); return 2 }
    const savedState = loadState()
    const sha = flags.sha ?? process.env.GITHUB_SHA ?? ''
    let sinceManifest = readJson(flags['since-manifest'])
    if (!sinceManifest && baselineIsOutdated(savedState)) {
      // The saved fingerprints use an older format: rebuild the baseline's own commit with the current code (scripts/indexnow/reference.mjs). Automatic, no input.
      const baseSha = savedState.baseline.sha
      try {
        sinceManifest = baseSha && baseSha === sha ? buildManifest(readInventory(dist, { vercelJson })) : buildReferenceManifest(baseSha, { workdir: flags['reference-dir'], log })
        log({ event: 'reference-ready', baseline: baseSha, pages: Object.keys(sinceManifest.pages).length })
      } catch (e) {
        const md = `### IndexNow — reference-failed\n\nThe saved baseline (commit \`${String(baseSha).slice(0, 7)}\`) uses an older fingerprint format and could not be rebuilt for comparison: ${e.message}\n\nNothing was sent and the saved state was not changed. The next run (next deployment or the 6-hourly check) tries again.`
        console.log(`\n${md}\n`)
        if (flags.report) fs.writeFileSync(flags.report, `${md}\n`)
        return 4
      }
    }
    const { state, report } = await runIndexNow({
      distDir: dist, vercelJson, state: savedState, sha, deployment: flags.deployment ? String(flags.deployment) : '',
      dryRun: Boolean(flags['dry-run']), approveLarge: Boolean(flags['approve-large']), sinceManifest, exclude: loadExclusions(flags.exclusions),
      verifyLive: Boolean(flags['verify-live']), fetchImpl: fetch, log,
    })
    const md = formatReport(report)
    console.log(`\n${md}\n`)
    if (flags.report) fs.writeFileSync(flags.report, `${md}\n`)
    if (stateFile && !flags['dry-run'] && JSON.stringify(state) !== JSON.stringify(loadState())) writeJson(stateFile, state)
    return report.status === 'held' ? 3 : report.status === 'failed' || report.status === 'partial' ? 1 : 0
  }
  if (cmd === 'submit-url') {
    if (!positional.length) { console.error('Usage: submit-url <url> [<url>...] [--dry-run] [--force]'); return 2 }
    const { state, result } = await submitManual(positional, { state: loadState(), distDir: flags.force ? undefined : fs.existsSync(path.join(dist, 'index.html')) ? dist : undefined, vercelJson, force: Boolean(flags.force), dryRun: Boolean(flags['dry-run']), fetchImpl: fetch, log })
    console.log(JSON.stringify({ ok: result.ok, dryRun: result.dryRun, submitted: result.submitted, wouldSubmit: result.wouldSubmit, failed: result.failed, rejected: result.rejected }, null, 2))
    if (stateFile && !flags['dry-run']) writeJson(stateFile, state)
    return result.ok && !(result.rejected.length && !result.submitted.length && !result.wouldSubmit?.length) ? 0 : 1
  }
  if (cmd === 'verify-key') {
    const r = await verifyKeyFile({ fetchImpl: fetch, location: flags.base ? `${flags.base}${new URL(KEY_LOCATION).pathname}` : KEY_LOCATION })
    console.log(JSON.stringify(r, null, 2))
    return r.ok ? 0 : 1
  }
  if (cmd === 'manifest') {
    const m = buildManifest(readInventory(dist, { vercelJson }))
    if (flags.out) writeJson(flags.out, m)
    else console.log(JSON.stringify(m))
    return 0
  }
  if (cmd === 'eligible') {
    const inv = readInventory(dist, { vercelJson })
    console.log(Object.values(inv.pages).filter((p) => p.kind === 'indexable').map((p) => p.url).join('\n'))
    return 0
  }
  if (cmd === 'reconcile') {
    const inv = readInventory(dist, { vercelJson })
    const sm = readSitemaps(dist)
    const inSitemap = new Set(Object.values(sm).flat().map(urlKey))
    const rows = Object.values(inv.pages).sort((a, b) => (a.key < b.key ? -1 : 1))
    const by = {}
    for (const p of rows) (by[p.kind] ??= []).push(p.key)
    const out = {
      htmlFiles: rows.length,
      byKind: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, v.length])),
      sitemapFiles: Object.fromEntries(Object.entries(sm).map(([k, v]) => [k, v.length])),
      indexableMissingFromSitemap: rows.filter((p) => p.kind === 'indexable' && !inSitemap.has(p.key)).map((p) => p.key),
      sitemapNotIndexable: [...inSitemap].filter((k) => inv.pages[k]?.kind !== 'indexable'),
      noindex: by.noindex ?? [],
      alternate: rows.filter((p) => p.kind === 'alternate').map((p) => `${p.key} → ${p.canonical}`),
      redirectRules: inv.redirects,
    }
    console.log(JSON.stringify(out, null, 2))
    return out.indexableMissingFromSitemap.length || out.sitemapNotIndexable.length ? 1 : 0
  }
  console.error('Commands: run | submit-url | verify-key | manifest | eligible | reconcile  (see the header of this file)')
  return 2
}

main().then((c) => process.exit(c ?? 0), (e) => { console.error(e); process.exit(1) })
