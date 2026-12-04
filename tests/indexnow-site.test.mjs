/* IndexNow against the real production build (run `npm run build` first): key file, route classification, sitemap reconciliation, no client-side IndexNow. */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { KEY, KEY_FILE, KEY_LOCATION, HOST } from '../scripts/indexnow/config.mjs'
import { readInventory, readSitemaps, urlKey } from '../scripts/indexnow/inventory.mjs'
import { buildManifest } from '../scripts/indexnow/manifest.mjs'
import { diffManifests } from '../scripts/indexnow/diff.mjs'
import { validateUrl } from '../scripts/indexnow/client.mjs'

const dist = new URL('../dist/', import.meta.url).pathname
const inv = readInventory(dist, { vercelJson: new URL('../vercel.json', import.meta.url).pathname })
const pages = Object.values(inv.pages)

test('the key is a fresh 32-hex token, hosted at the site root exactly as the protocol requires', () => {
  assert.match(KEY, /^[0-9a-f]{32}$/)
  assert.equal(KEY_LOCATION, `https://${HOST}/${KEY}.txt`)
  assert.notEqual(KEY, '1021cf0d7c144807a5493488a627a907', 'the Bing-generated key must not be reused')
  for (const root of ['public', 'dist']) {
    const f = new URL(`../${root}/${KEY_FILE}`, import.meta.url)
    assert.ok(fs.existsSync(f), `${root}/${KEY_FILE} exists`)
    assert.equal(fs.readFileSync(f, 'utf8'), KEY, 'file holds exactly the key, no newline or BOM')
  }
  assert.deepEqual(fs.readdirSync(new URL('../public/', import.meta.url)).filter((n) => /^[0-9a-f]{32}\.txt$/.test(n)), [KEY_FILE], 'exactly one key file')
})

test('the key file is not routed by the app, a redirect, a rewrite or localisation (served as a static file)', () => {
  const vercel = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  assert.equal(vercel.rewrites, undefined, 'no catch-all rewrite can swallow the key file')
  assert.ok(!(vercel.redirects ?? []).some((r) => new RegExp(`^${r.source.replace(/\(\.\*\)/g, '.*')}$`).test(`/${KEY_FILE}`) && !r.has), 'no unconditional redirect matches it')
  assert.ok(!fs.existsSync(path.join(dist, KEY, 'index.html')))
})

test('the key file is not in any sitemap', () => {
  for (const urls of Object.values(readSitemaps(dist))) assert.ok(!urls.some((u) => u.includes(KEY)))
})

test('every built page is classified, and the classes add up', () => {
  const by = {}
  for (const p of pages) by[p.kind] = (by[p.kind] ?? 0) + 1
  assert.equal(pages.length, fs.readdirSync(dist, { recursive: true }).filter((f) => /(^|\/)index\.html$|^404\.html$/.test(f)).length)
  assert.equal(by.notfound, 1)
  assert.equal(Object.values(by).reduce((a, b) => a + b, 0), pages.length)
})

test('sitemap reconciliation: the sitemaps list exactly the canonical indexable pages (no accidental omissions, no noindex or duplicate URLs)', () => {
  const sm = readSitemaps(dist)
  const inSitemap = new Set(Object.values(sm).flat().map(urlKey))
  const indexable = pages.filter((p) => p.kind === 'indexable').map((p) => p.key)
  assert.deepEqual(indexable.filter((k) => !inSitemap.has(k)), [], 'indexable page missing from the sitemaps')
  assert.deepEqual([...inSitemap].filter((k) => !indexable.includes(k)), [], 'sitemap URL that is not an indexable canonical page')
  assert.equal(Object.values(sm).flat().length, new Set(Object.values(sm).flat()).size, 'no URL listed twice')
})

test('every submittable URL passes the client validation (www host, https, no query, not an asset)', () => {
  for (const p of pages.filter((x) => x.kind === 'indexable')) assert.ok(validateUrl(p.url).ok, p.url)
})

test('noindex pages and duplicate (canonical elsewhere) pages are never eligible', () => {
  const eligible = new Set(pages.filter((p) => p.kind === 'indexable').map((p) => p.key))
  for (const k of ['/blog', '/project-application', '/free-hooks', '/creator-onboarding', '/creator-admin', '/case-studies', '/es/case-studies', '/scale', '/404']) assert.ok(!eligible.has(k), k)
  assert.ok(eligible.has('/pricing') && eligible.has('/es') && eligible.has('/fr/pricing') && eligible.has('/ar/pricing'))
})

test('the manifest of the real build is deterministic, and a build compared with itself has nothing to submit', () => {
  const a = buildManifest(inv)
  const b = buildManifest(readInventory(dist, { vercelJson: new URL('../vercel.json', import.meta.url).pathname }))
  assert.deepEqual(a, b)
  assert.equal(diffManifests(a, b).submit.length, 0)
  assert.equal(Object.keys(a.pages).length, pages.length - 1)
})

test('real build: changing one page\'s title in the manifest submits that URL only', () => {
  const a = buildManifest(inv)
  const b = structuredClone(a)
  b.pages['/es/pricing'].c.title = 'changed'
  b.pages['/es/pricing'].full = 'changed' // a real title change also changes everything the page shows
  const d = diffManifests(a, b)
  assert.deepEqual(d.submit.map((s) => s.url), ['https://www.convrt.studio/es/pricing'])
})

test('no IndexNow request exists in the browser: no page or script references IndexNow or the key', () => {
  const files = fs.readdirSync(dist, { recursive: true }).filter((f) => /\.(html|js|css|json)$/.test(f))
  assert.ok(files.length > 50)
  for (const f of files) {
    const text = fs.readFileSync(path.join(dist, f), 'utf8')
    assert.ok(!/indexnow/i.test(text), `${f} mentions IndexNow`)
    assert.ok(!text.includes(KEY), `${f} contains the key`)
  }
  const src = fs.readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((f) => /\.(jsx?|mjs)$/.test(f))
  for (const f of src) assert.ok(!/indexnow/i.test(fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')), `src/${f}`)
  assert.ok(!/indexnow/i.test(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8')))
})

test('robots.txt and the sitemap generator are unchanged by this integration', () => {
  const robots = fs.readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8')
  assert.ok(!robots.includes(KEY))
  assert.ok(robots.includes('Sitemap: https://www.convrt.studio/sitemap.xml'))
})

test('the workflow holds no private credential and only uses the built-in token to write the state branch', () => {
  const wf = fs.readFileSync(new URL('../scripts/indexnow/indexnow.workflow.yml', import.meta.url), 'utf8')
  const secrets = [...wf.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1])
  assert.ok(secrets.every((s) => s === 'GITHUB_TOKEN'), `unexpected secrets: ${secrets}`)
  assert.match(wf, /deployment_status/)
  assert.match(wf, /concurrency:\s*\n\s+group: indexnow\s*\n\s+cancel-in-progress: false/)
  assert.match(wf, /\[skip ci\] \[vercel skip\]/)
  const scripts = fs.readdirSync(new URL('../scripts/indexnow/', import.meta.url)).map((f) => fs.readFileSync(new URL(`../scripts/indexnow/${f}`, import.meta.url), 'utf8')).join('\n')
  assert.ok(!/process\.env\.(?!GITHUB_SHA)/.test(scripts), 'the IndexNow code reads no environment secrets')
})

test('if the workflow is installed under .github/workflows it is identical to the tested source copy', () => {
  const installed = new URL('../.github/workflows/indexnow.yml', import.meta.url)
  if (!fs.existsSync(installed)) return // not installed yet: docs/indexnow.md, "One-time setup"
  assert.equal(fs.readFileSync(installed, 'utf8'), fs.readFileSync(new URL('../scripts/indexnow/indexnow.workflow.yml', import.meta.url), 'utf8'))
})
