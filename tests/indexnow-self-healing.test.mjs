/* Self-healing IndexNow (owner request, 4 Dec 2026): when the saved baseline was written by an older fingerprint format, the run rebuilds the baseline's
   commit with the CURRENT code by itself (no since_ref, no manual dispatch), submits only genuinely changed URLs, and saves a current-format baseline.
   A failure to rebuild never sends anything and never advances the baseline. Synthetic builds, mocked network.
   Run with: node --test tests/indexnow-self-healing.test.mjs */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { runIndexNow } from '../scripts/indexnow/run.mjs'
import { buildManifest, DETECTOR_VERSION } from '../scripts/indexnow/manifest.mjs'
import { readInventory } from '../scripts/indexnow/inventory.mjs'
import { baselineIsOutdated, buildReferenceManifest } from '../scripts/indexnow/reference.mjs'
import { makeDist, baseSpec, apiFetch } from './helpers/indexnow-site.mjs'

const CLI = new URL('../scripts/indexnow/cli.mjs', import.meta.url).pathname
const nosleep = async () => {}
const T0 = Date.parse('2026-12-04T10:00:00Z')
const CARD = 'Related article: Video Advertising Statistics'

/* The Day3 pattern: a card on 5 English pages is page content (below sharedMinPages = 6); when a 6th page carries it, it becomes shared chrome and the
   untouched 5 pages' OWN hashes move although everything they show is identical. */
const withCard = (n) => Object.fromEntries(['/', '/pricing', '/ugc-video-agency', '/spokesperson-video-production', '/about', '/contact'].slice(0, n).map((r) => [r, { shared: ['Ready to scale? Start with a free strategy call.', CARD] }]))
const legacyOf = (dist, sha = '0049fc4923951f19e7a2a36ad74db35511d6692f') => {
  const m = buildManifest(readInventory(dist, {}))
  delete m.detector
  for (const p of Object.values(m.pages)) delete p.full
  return { version: 1, baseline: { sha, at: '2026-12-04T14:42:11.870Z', manifest: m }, lastSubmitted: {}, history: [], processed: [] }
}
const writeState = (state) => { const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-state-')), 'state.json'); fs.writeFileSync(f, JSON.stringify(state)); return f }
/* A built tree as buildReferenceManifest expects it: <dir>/dist. */
const tree = (dist) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-tree-')); fs.cpSync(dist, path.join(d, 'dist'), { recursive: true }); return d }
const cli = (args) => spawnSync('node', [CLI, ...args], { encoding: 'utf8' })

test('baselineIsOutdated: a baseline without the current detector version is outdated; a current one and an empty state are not', () => {
  const dist = makeDist(baseSpec())
  assert.equal(baselineIsOutdated(legacyOf(dist)), true)
  const current = legacyOf(dist)
  current.baseline.manifest = buildManifest(readInventory(dist, {}))
  assert.equal(current.baseline.manifest.detector, DETECTOR_VERSION)
  assert.equal(baselineIsOutdated(current), false)
  assert.equal(baselineIsOutdated({ baseline: null }), false)
  assert.equal(baselineIsOutdated(undefined), false)
})

test('the bug this heals: a legacy baseline compared with the new build reports untouched pages as updated', async () => {
  const before = makeDist(baseSpec(withCard(5)))
  const after = makeDist(baseSpec(withCard(6)))
  const r = await runIndexNow({ distDir: after, state: legacyOf(before), sha: 'bbb', dryRun: true, fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 })
  assert.ok(r.report.submit.length >= 5, 'false positives without the reference rebuild')
})

test('automatic heal (CLI, no since_ref): only genuinely changed URLs are candidates and a current-format baseline is saved', () => {
  const before = makeDist(baseSpec(withCard(5)))
  const after = makeDist(baseSpec({ ...withCard(6), '/blog/new-article': { h1: 'New article' } }))
  const stateFile = writeState(legacyOf(before))
  const dry = cli(['run', '--dist', after, '--state', stateFile, '--sha', 'bbb', '--reference-dir', tree(before), '--dry-run'])
  assert.equal(dry.status, 0, dry.stderr)
  assert.match(dry.stdout, /reference-ready/)
  assert.match(dry.stdout, /\| https:\/\/www\.convrt\.studio\/blog\/new-article \| New/)
  assert.doesNotMatch(dry.stdout, /\| https:\/\/www\.convrt\.studio\/(pricing|about|contact) \|/, 'identical pages are not submitted')
  assert.match(dry.stdout, /Newly discovered URLs \(1\)/)
  assert.doesNotMatch(dry.stdout, /Updated URLs/)
  assert.deepEqual(JSON.parse(fs.readFileSync(stateFile, 'utf8')).baseline.manifest.detector, undefined, 'a dry run saves nothing')
})

test('automatic heal with nothing to send saves a current-format baseline (later runs need no rebuild)', () => {
  const before = makeDist(baseSpec(withCard(5)))
  const after = makeDist(baseSpec(withCard(6)))
  const stateFile = writeState(legacyOf(before))
  const r = cli(['run', '--dist', after, '--state', stateFile, '--sha', 'bbb', '--reference-dir', tree(before)])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /IndexNow — no-changes/)
  const saved = JSON.parse(fs.readFileSync(stateFile, 'utf8'))
  assert.equal(saved.baseline.manifest.detector, DETECTOR_VERSION)
  assert.equal(saved.baseline.sha, 'bbb')
  assert.equal(baselineIsOutdated(saved), false)
  // The second run needs no reference at all.
  const again = cli(['run', '--dist', after, '--state', stateFile, '--sha', 'ccc'])
  assert.equal(again.status, 0, again.stderr)
  assert.doesNotMatch(again.stdout, /reference-build|reference-ready/)
})

test('when the baseline commit is the commit being built, the current build is the reference (no fetch, no second build)', () => {
  const dist = makeDist(baseSpec(withCard(5)))
  const stateFile = writeState(legacyOf(dist, 'bbb1234'))
  const r = cli(['run', '--dist', dist, '--state', stateFile, '--sha', 'bbb1234'])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /reference-ready/)
  assert.match(r.stdout, /no-changes/)
})

test('a reference that cannot be rebuilt: exit 4, nothing sent, saved state untouched, clear message (retried by the next run)', () => {
  const after = makeDist(baseSpec())
  const state = legacyOf(makeDist(baseSpec()))
  const stateFile = writeState(state)
  const before = fs.readFileSync(stateFile, 'utf8')
  const r = cli(['run', '--dist', after, '--state', stateFile, '--sha', 'bbb', '--reference-dir', path.join(os.tmpdir(), 'does-not-exist-xyz')])
  assert.equal(r.status, 4)
  assert.match(r.stdout, /reference-failed/)
  assert.match(r.stdout, /Nothing was sent and the saved state was not changed/)
  assert.equal(fs.readFileSync(stateFile, 'utf8'), before)
})

test('buildReferenceManifest: fetch, worktree, npm ci, build, fingerprint, then always clean up; a non-hash ref is refused', () => {
  const calls = []
  const built = makeDist(baseSpec())
  const exec = (cmd, args, opts) => {
    calls.push([cmd, ...args].join(' '))
    if (cmd === 'npm' && args[0] === 'run') fs.cpSync(built, path.join(opts.cwd, 'dist'), { recursive: true })
    if (cmd === 'git' && args[0] === 'worktree' && args[1] === 'add') fs.mkdirSync(args[3], { recursive: true })
  }
  const sha = '0049fc4923951f19e7a2a36ad74db35511d6692f'
  const m = buildReferenceManifest(sha, { exec })
  assert.equal(m.detector, DETECTOR_VERSION)
  assert.ok(Object.keys(m.pages).length > 10)
  assert.deepEqual(calls.map((c) => c.split(' ').slice(0, 3).join(' ')), ['git fetch --depth', 'git worktree add', 'npm ci', 'npm run build', 'git worktree remove'])
  assert.match(calls[0], /fetch --depth 1 origin 0049fc4923951f19e7a2a36ad74db35511d6692f$/)
  // Cleanup also happens when the build fails.
  const failing = []
  assert.throws(() => buildReferenceManifest(sha, { exec: (cmd, args) => { failing.push(`${cmd} ${args[0]} ${args[1] ?? ''}`.trim()); if (cmd === 'npm') throw new Error('build failed') } }), /build failed/)
  assert.ok(failing.some((c) => c.startsWith('git worktree remove')))
  assert.throws(() => buildReferenceManifest('main; rm -rf /', { exec }), /not a commit hash/)
  assert.throws(() => buildReferenceManifest(undefined, { exec }), /not a commit hash/)
})

test('bundle filename changes alone (shared JavaScript/CSS hashes) never produce a candidate', async () => {
  const a = makeDist(baseSpec(Object.fromEntries(Object.keys(baseSpec()).map((r) => [r, { assetHash: 'AAAA1111' }]))))
  const b = makeDist(baseSpec(Object.fromEntries(Object.keys(baseSpec()).map((r) => [r, { assetHash: 'BBBB2222' }]))))
  const state = (await runIndexNow({ distDir: a, sha: 'aaa', fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 })).state
  const r = await runIndexNow({ distDir: b, state, sha: 'bbb', dryRun: true, fetchImpl: apiFetch(), sleep: nosleep, now: () => T0 })
  assert.equal(r.report.submit.length, 0)
  assert.equal(r.report.status, 'dry-run')
})

test('the workflow needs no change: the automatic path uses only commands and permissions the installed workflow already has', () => {
  const wf = fs.readFileSync(new URL('../scripts/indexnow/indexnow.workflow.yml', import.meta.url), 'utf8')
  assert.match(wf, /permissions:\s*\n\s*contents: write # only used to push the `indexnow-state` branch/)
  assert.match(wf, /node scripts\/indexnow\/cli\.mjs run "\$\{ARGS\[@\]\}"/)
  assert.doesNotMatch(wf, /secrets\.(?!GITHUB_TOKEN)/)
})
