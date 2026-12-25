/* The sharded rendering audit (scripts/audit-rendering.mjs, .github/workflows/rendering-validation.yml): the shards together are exactly the full list of pages, and the
   coverage gate fails on anything missing, repeated, unfinished, failing or foreign. No browser here: reports are synthetic, and the real CLI and its exit code are tested.
   Run with: node --test tests/rendering-audit-shards.test.mjs */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const ROOT = new URL('..', import.meta.url).pathname
const CLI = path.join(ROOT, 'scripts/audit-rendering.mjs')
const COMMIT = 'abc1234'
const SHARDS = 4
const WORKFLOW = fs.readFileSync(path.join(ROOT, '.github/workflows/rendering-validation.yml'), 'utf8')
/* The exclusion CI really uses, so these tests cover that exact pattern. */
const EXCLUDE = WORKFLOW.match(/^ {2}AUDIT: .* --exclude (\S+)$/m)[1]
const PAGES = ['/', '/about', '/ar', '/ar/creator-showcase', '/ar/pricing', '/blog/a', '/creator-showcase', '/es', '/es/creator-showcase', '/fr', '/fr/creator-showcase', '/pricing']
const PRIVATE = ['/creator-admin', '/creator-onboarding', '/creator-onboarding/agreement', '/creator-onboarding/privacy']
const langOf = (p) => (p.match(/^\/(ar|es|fr)(\/|$)/) || [])[1] ?? 'en'
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const audit = (dist, ...args) => spawnSync('node', [CLI, '--urls', 'dist', '--dist', dist, '--conditions', 'js,nojs', '--faults', '--exclude', EXCLUDE, '--commit', COMMIT, ...args], { encoding: 'utf8' })

/* A small build: 12 eligible pages, the private creator pages, two made-up neighbours of /creator-showcase, one HTML file that is not a page. */
function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-shards-'))
  const dist = path.join(dir, 'dist')
  for (const p of [...PAGES, ...PRIVATE, '/creator-showcase-draft', '/creator-showcase/private', '/assets/x']) {
    fs.mkdirSync(path.join(dist, p), { recursive: true })
    fs.writeFileSync(path.join(dist, p, 'index.html'), `<html lang="${langOf(p)}"><head><title>${p}</title></head><body><div id="root"></div></body></html>`)
  }
  fs.writeFileSync(path.join(dist, '404.html'), '<html></html>')
  const roster = path.join(dir, 'roster.json')
  const made = audit(dist, '--shards', String(SHARDS), '--roster-out', roster)
  assert.equal(made.status, 0, made.stderr)
  const reports = path.join(dir, 'reports')
  const list = read(roster)
  for (let i = 1; i <= SHARDS; i++) {
    const paths = list.routes.map((r) => r.path).filter((_, k) => k % SHARDS === i - 1)
    write(reports, i, {
      shard: { index: i, count: SHARDS, commit: COMMIT, dist: list.dist, settings: list.settings, paths, startedAt: '2026-12-25T00:00:00Z', complete: true, seconds: 1 },
      summary: { audited: paths.length, affected: 0 },
      records: paths.map(record),
    })
  }
  return { dir, dist, roster, reports }
}
const fileOf = (reports, i) => path.join(reports, `rendering-audit-shard-${i}`, `rendering-audit-shard-${i}.json`)
const write = (reports, i, data) => { fs.mkdirSync(path.dirname(fileOf(reports, i)), { recursive: true }); fs.writeFileSync(fileOf(reports, i), JSON.stringify(data)) }
function record(p) {
  const lang = langOf(p), canonical = `https://www.convrt.studio${p}`
  const m = () => ({ htmlLang: lang, canonical, rootChildren: 1, rootTextLen: 900, mainTextLen: 800, h1s: ['A headline'], hydrationErrors: [] })
  const rec = { path: p, raw: { status: 200, htmlLang: lang, canonical, ssrPath: p, rootEmpty: false, h1s: ['A headline'], mainTextLen: 800 }, js: m(), nojs: m(), 'fault-chunks': m() }
  if (lang !== 'en') rec['fault-dictionary'] = m()
  return { ...rec, 'fault-all-scripts': m(), 'fault-runtime-error': m(), problems: [] }
}
const gate = (s, shards = SHARDS) => {
  const out = path.join(s.dir, 'merged.json')
  const r = audit(s.dist, '--shards', String(shards), '--roster', s.roster, '--verify-shards', s.reports, '--out', out)
  return { status: r.status, text: r.stdout + r.stderr, merged: fs.existsSync(out) ? read(out) : null }
}
/* Break one thing, then the gate must exit 1 and say why. */
const breaks = (name, change, reason) => test(`gate fails: ${name}`, () => {
  const s = setup()
  change(s, (i, fn) => { const d = read(fileOf(s.reports, i)); fn(d); write(s.reports, i, d) })
  const r = gate(s)
  assert.equal(r.status, 1, r.text)
  assert.match(r.text, reason)
  assert.equal(r.merged.summary.ok, false)
})

test('the page list is every index.html except assets and the excluded pages, sorted; sharding deals it out evenly', () => {
  const s = setup()
  const list = read(s.roster)
  assert.deepEqual(list.routes, PAGES.map((p) => ({ path: p, lang: langOf(p) })))
  const shards = [1, 2, 3, 4].map((i) => read(fileOf(s.reports, i)).shard.paths)
  assert.deepEqual(shards.map((x) => x.length), [3, 3, 3, 3])
  assert.deepEqual(shards.flat().sort(), PAGES)
})

test('the exclusion lets in exactly the public /creator-showcase; every private creator path stays out', () => {
  const now = new RegExp(EXCLUDE), before = /^\/creator-/
  const generated = [...PAGES, ...PRIVATE, '/creator-showcase-draft', '/creator-showcase/private', '/creators']
  assert.deepEqual(generated.filter((p) => before.test(p) !== now.test(p)), ['/creator-showcase'])
  for (const p of PRIVATE) assert.ok(now.test(p), p)
})

breaks('the English showcase was not audited', (s, edit) => edit(3, (d) => { d.records = d.records.filter((r) => r.path !== '/creator-showcase'); d.summary.audited = d.records.length }), /\/creator-showcase: not audited/)

test('gate passes on complete reports, counts every condition and merges the records', () => {
  const r = gate(setup())
  assert.equal(r.status, 0, r.text)
  assert.deepEqual(r.merged.records.map((x) => x.path).sort(), PAGES)
  assert.deepEqual(r.merged.summary.passed, { raw: 12, js: 12, mobile: 0, nojs: 12, 'fault-chunks': 12, 'fault-dictionary': 7, 'fault-all-scripts': 12, 'fault-runtime-error': 12 })
})

breaks('a shard has no report', (s) => fs.rmSync(path.dirname(fileOf(s.reports, 3)), { recursive: true }), /shard 3: no report/)
breaks('no reports at all', (s) => fs.rmSync(s.reports, { recursive: true }), /shard 1: no report/)
breaks('a cancelled shard left a partial report', (s, edit) => edit(2, (d) => { d.shard.complete = false; delete d.summary; d.records.pop() }), /shard 2: the audit did not finish/)
breaks('a report is truncated', (s) => fs.writeFileSync(fileOf(s.reports, 1), '{"shard":'), /unreadable report/)
breaks('two reports for one shard', (s) => { const d = read(fileOf(s.reports, 1)); fs.writeFileSync(path.join(s.reports, 'again.json'), JSON.stringify(d)) }, /shard 1: more than one report/)
breaks('a page is missing', (s, edit) => edit(1, (d) => { d.records.pop(); d.summary.audited-- }), /: not audited/)
breaks('a page is missing and dropped from the shard list too', (s, edit) => edit(1, (d) => { d.records.pop(); d.summary.audited--; d.shard.paths.pop() }), /not the one assigned to it/)
breaks('a page is audited twice in one shard', (s, edit) => edit(1, (d) => { d.records.push(d.records[0]); d.summary.audited++ }), /audited 2 times \(shards 1, 1\)/)
breaks('a page is audited by two shards', (s, edit) => edit(2, (d) => { d.records.push(record('/')); d.summary.audited++ }), /audited 2 times \(shards 1, 2\)/)
breaks('a page outside the list', (s, edit) => edit(1, (d) => { d.records.push(record('/creator-admin')); d.summary.audited++ }), /creator-admin: audited but not eligible/)
breaks('a page has a problem', (s, edit) => edit(1, (d) => { d.records[0].problems = ['js: BLANK (root has no content)']; d.summary.affected = 1 }), /js: BLANK/)
breaks('a blank page reported as fine', (s, edit) => edit(1, (d) => { d.records[0]['fault-chunks'].rootTextLen = 0 }), /fault-chunks: BLANK/)
breaks('a navigation error reported as fine', (s, edit) => edit(1, (d) => { d.records[0].js = { navigationError: 'Timeout' } }), /js: Timeout/)
breaks('measurements are empty', (s, edit) => edit(1, (d) => { d.records[0].js = {} }), /unusable measurements/)
breaks('a condition was skipped', (s, edit) => edit(1, (d) => { delete d.records[0]['fault-runtime-error'] }), /fault-runtime-error was not run/)
breaks('the dictionary fault was skipped on a translated page', (s, edit) => edit(3, (d) => { delete d.records[0]['fault-dictionary'] }), /\/ar: fault-dictionary was not run/)
breaks('another commit', (s, edit) => edit(1, (d) => { d.shard.commit = 'other' }), /shard 1: commit other/)
breaks('another build', (s, edit) => edit(1, (d) => { d.shard.dist = 'other' }), /shard 1: audited a different build/)
breaks('other conditions or exclusions', (s, edit) => edit(1, (d) => { d.shard.settings.exclude = '^/blog' }), /different conditions or exclusions/)
breaks('a page appears in the build after the list was written', (s) => { fs.mkdirSync(path.join(s.dist, 'new')); fs.writeFileSync(path.join(s.dist, 'new/index.html'), '<html lang="en"></html>') }, /\/new: not audited/)
breaks("the build job's list is missing", (s) => fs.rmSync(s.roster), /list cannot be read/)

test('gate fails when it expects more shards than ran', () => {
  const r = gate(setup(), 5)
  assert.equal(r.status, 1)
  assert.match(r.text, /shard 5: no report/)
})

test('an invalid shard is refused instead of auditing nothing', () => {
  const s = setup()
  for (const bad of ['0/4', '5/4', 'x/4', '1/0', '1']) assert.equal(audit(s.dist, '--shard', bad).status, 2, bad)
})

test('workflow: the matrix is exactly 1..SHARDS, the audited set is pinned, and the gate always runs and needs every job', () => {
  const yml = WORKFLOW
  const n = Number(yml.match(/^ {2}SHARDS: (\d+)$/m)[1])
  assert.deepEqual(JSON.parse(yml.match(/shard: (\[[^\]]+\])/)[1]), Array.from({ length: n }, (_, i) => i + 1))
  assert.match(yml, /^ {2}AUDIT: --urls dist --dist dist --conditions js,nojs --faults --exclude \^\/creator-\(\?!showcase\$\)$/m)
  assert.equal(yml.match(/audit-rendering\.mjs (--base \S+ )?\$AUDIT /g).length, 3)
  const last = yml.slice(yml.indexOf('\n  rendering:\n'))
  assert.match(last, /needs: \[build, audit\]\n {4}if: always\(\)/)
  assert.match(last, /\[ "\$BUILD" = success \] && \[ "\$AUDITS" = success \]/)
  assert.doesNotMatch(yml, /continue-on-error|\|\| true/)
  for (const m of yml.matchAll(/timeout-minutes: (\d+)/g)) assert.ok(Number(m[1]) <= 30)
})
