/* Rendering audit: does every URL ship real, route-specific content in the raw HTML, and does that content SURVIVE JavaScript?

     node scripts/audit-rendering.mjs --base https://www.convrt.studio --urls sitemap --out audit.json
     node scripts/audit-rendering.mjs --base http://localhost:4871 --urls dist --dist dist --faults --out audit.json
     node scripts/audit-rendering.mjs --base http://localhost:4871 --urls /,/ar/case-studies/graspo --conditions raw,js

   --urls          sitemap (the base's /sitemap.xml) | dist (every built HTML file under --dist) | a comma-separated list of paths
   --conditions    comma list of: raw (HTTP response, no browser) · js (desktop Chromium) · mobile (390x844, 4x CPU, slow 4G) · nojs (JavaScript off)
                   default: all four
   --exclude       a regular expression: routes matching it are skipped (CI skips the private creator pages, which are client-rendered tools by design)
   --faults        also re-load every URL with its lazily loaded JavaScript chunks blocked, then with the language dictionary chunk blocked, then with ALL
                   scripts blocked, then with a browser API missing (IntersectionObserver throws, as in an old or restricted renderer): the page must keep its
                   content in each case (a failed nonessential resource or a runtime error must never blank a page)
   --concurrency   pages in parallel (default 4)

   Sharding (CI; needs --urls dist). The sorted list of eligible pages is dealt out like cards, page i to shard i mod n, so shards are disjoint, equally sized and mix the languages.
   Every condition of one page stays in one shard. The three modes below take the same --dist, --conditions, --faults and --exclude, so "eligible" is decided by one piece of code.
   --shard 2/4     audit only that shard's pages; the report also records the page list, the commit (--commit) and a fingerprint of dist
   --roster-out f  no browser: write the complete list of eligible pages of this build (with --shards n) and exit
   --verify-shards dir   no browser: the coverage gate. Rebuilds the list from dist, compares it with --roster f, reads the --shards n reports in dir and fails unless every
                   eligible page was audited exactly once, against this build and commit, with every condition that applies to it present and passing. Anything missing, repeated,
                   unfinished, unreadable or unexpected is a failure. Writes the merged report to --out.

   Why it exists (4 Dec 2026): Search Console rendered /ar/case-studies/graspo as a black page. The raw HTML was complete; React removed it after a route chunk failed to
   load, because nothing caught the error. This script measures both halves of that story for every URL and fails (exit 1) on any URL where content is missing or disappears.

   Needs playwright-core (not a project dependency: `npm i --no-save playwright-core`, or PLAYWRIGHT_CORE=/path/to/playwright-core) and a Chromium
   (default: Playwright's own; CHROME_PATH overrides, e.g. the macOS Google Chrome). Output: one JSON record per URL plus a summary on stdout. */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d }
const flag = (k) => process.argv.includes(`--${k}`)
const base = arg('base', 'http://localhost:4871').replace(/\/$/, '')
const urlsArg = arg('urls', 'sitemap')
const dist = path.resolve(arg('dist', 'dist'))
const out = arg('out', '')
const conditions = new Set(arg('conditions', 'raw,js,mobile,nojs').split(','))
const faults = flag('faults')
const concurrency = Number(arg('concurrency', '4'))
const exclude = arg('exclude', '') ? new RegExp(arg('exclude')) : null
const commit = arg('commit', '')
const shardArg = arg('shard', '')
const rosterOut = arg('roster-out', '')
const verifyDir = arg('verify-shards', '')
const shardCount = Number(shardArg ? shardArg.split('/')[1] : arg('shards', '0'))
const shardIndex = shardArg ? Number(shardArg.split('/')[0]) : 0
const usage = (m) => { console.error(m); process.exit(2) }
if (shardArg || rosterOut || verifyDir) {
  if (urlsArg !== 'dist') usage('Sharding needs --urls dist.')
  if (!Number.isInteger(shardCount) || shardCount < 1) usage('Give the number of shards (--shard i/n or --shards n).')
  if (shardArg && !(Number.isInteger(shardIndex) && shardIndex >= 1 && shardIndex <= shardCount)) usage(`--shard ${shardArg} is not a shard.`)
}
const GOOGLEBOT = 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'

/* ── URL list ─────────────────────────────────────────────────────────────────────────── */
async function listUrls() {
  if (urlsArg === 'sitemap') {
    const xml = await (await fetch(`${base}/sitemap.xml`)).text()
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname.replace(/\/$/, '') || '/')
  }
  if (urlsArg === 'dist') {
    const found = []
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'assets') walk(f) } else if (e.name === 'index.html') found.push('/' + path.relative(dist, path.dirname(f)).replace(/\\/g, '/')) } }
    walk(dist)
    return found.map((p) => (p === '/.' || p === '/' ? '/' : p)).sort()
  }
  return urlsArg.split(',').map((s) => s.trim()).filter(Boolean)
}

/* ── A. raw HTTP response (no JavaScript, no browser) ─────────────────────────────────── */
const strip = (h) => h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim()
function rawMetrics(html) {
  const head = html.slice(0, html.indexOf('</head>'))
  const rootAt = html.indexOf('<div id="root"')
  const root = rootAt >= 0 ? html.slice(rootAt) : ''
  const rootOpen = (root.match(/^<div id="root"[^>]*>/) || [''])[0]
  const mainAt = root.indexOf('<main')
  const main = mainAt >= 0 ? root.slice(mainAt, root.indexOf('</main>', mainAt)) : ''
  return {
    htmlLang: (html.match(/<html[^>]*\blang="([^"]*)"/) || [])[1] ?? null,
    htmlDir: (html.match(/<html[^>]*\bdir="([^"]*)"/) || [])[1] ?? null,
    title: (head.match(/<title>([^<]*)<\/title>/) || [])[1] ?? null,
    canonical: (head.match(/rel="canonical" href="([^"]*)"/) || [])[1] ?? null,
    robots: (head.match(/name="robots" content="([^"]*)"/) || [])[1] ?? null,
    hreflang: (head.match(/rel="alternate" hreflang=/g) || []).length,
    jsonLd: (head.match(/application\/ld\+json/g) || []).length,
    ssrPath: (rootOpen.match(/data-ssr-path="([^"]*)"/) || [])[1] ?? null,
    rootEmpty: rootOpen !== '' && /^<div id="root"[^>]*><\/div>/.test(root),
    h1s: [...root.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1])),
    mainTextLen: strip(main).length,
    rootTextLen: strip(root.replace(/<div id="consent-root"[\s\S]*$/, '')).length,
    internalLinks: (root.match(/<a [^>]*href="\/[^"#]/g) || []).length,
  }
}
async function rawCheck(p) {
  const res = await fetch(base + p, { headers: { 'user-agent': GOOGLEBOT }, redirect: 'manual' })
  const html = await res.text()
  return { status: res.status, location: res.headers.get('location'), xRobots: res.headers.get('x-robots-tag'), bytes: html.length, ...(res.status === 200 ? rawMetrics(html) : {}) }
}

/* ── B–F. browser ──────────────────────────────────────────────────────────────────────── */
/* Runs inside the page. Reads the live DOM the way a crawler's renderer would. */
function pageMetrics() {
  const clean = (s) => (s || '').replace(/\s+/g, ' ').trim()
  const root = document.getElementById('root')
  const main = document.querySelector('main')
  const rect = (el) => { const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) } }
  return {
    htmlLang: document.documentElement.getAttribute('lang'),
    htmlDir: document.documentElement.getAttribute('dir'),
    title: document.title,
    canonical: (document.querySelector('link[rel="canonical"]') || {}).href ?? null,
    robots: (document.querySelector('meta[name="robots"]') || {}).content ?? null,
    hreflang: document.querySelectorAll('link[rel="alternate"][hreflang]').length,
    rootChildren: root ? root.children.length : -1,
    h1s: [...document.querySelectorAll('#root h1')].map((h) => clean(h.textContent)),
    mainTextLen: main ? clean(main.innerText).length : 0,
    rootTextLen: root ? clean(root.innerText).length : 0,
    internalLinks: root ? root.querySelectorAll('a[href^="/"]').length : 0,
    mainBox: main ? rect(main) : null,
    consentRoot: !!document.getElementById('consent-root'),
    hydrationErrors: window.__hydrationErrors || [],
    hydration: document.documentElement.getAttribute('data-hydration'),
  }
}

async function loadPlaywright() {
  const spec = process.env.PLAYWRIGHT_CORE
  const mod = spec ? await import(pathToFileURL(path.join(spec, 'index.mjs')).href) : await import('playwright-core')
  return mod.chromium ?? mod.default.chromium
}

function entryAndStatics(html) {
  const keep = new Set()
  for (const m of html.matchAll(/<(?:script|link)[^>]*(?:src|href)="(\/assets\/[^"]+\.js)"/g)) keep.add(m[1])
  return keep
}

async function browserCheck(browser, p, kind, fault, keepJs) {
  const mobile = kind === 'mobile'
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
    javaScriptEnabled: kind !== 'nojs',
    userAgent: mobile ? GOOGLEBOT : undefined,
  })
  const page = await ctx.newPage()
  const errors = [], failed = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e.message).slice(0, 160)}`))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 160)}`) })
  page.on('requestfailed', (r) => failed.push(`${r.failure()?.errorText ?? 'failed'} ${new URL(r.url()).pathname}`))
  page.on('response', (r) => { if (r.status() >= 400 && new URL(r.url()).origin === base) failed.push(`${r.status()} ${new URL(r.url()).pathname}`) })
  if (mobile) {
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  }
  if (fault === 'runtime-error') await page.addInitScript(() => { window.IntersectionObserver = function () { throw new Error('IntersectionObserver unavailable (simulated)') } })
  if (fault && fault !== 'runtime-error') {
    await page.route(/\/assets\/[^?]+\.js(\?.*)?$/, (route) => {
      const u = new URL(route.request().url()).pathname
      const isDict = /\/assets\/dict-(es|fr|ar)-/.test(u)
      const block = fault === 'all-scripts' ? true : fault === 'dictionary' ? isDict : !keepJs.has(u) // 'chunks': every lazily loaded chunk
      return block ? route.abort('failed') : route.continue()
    })
  }
  try {
    await page.goto(base + p, { waitUntil: 'load', timeout: 60000 })
    if (kind !== 'nojs') await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {})
    await page.waitForTimeout(mobile ? 3500 : 1500)
    const metrics = await page.evaluate(pageMetrics)
    return { ...metrics, errors: errors.slice(0, 6), failedResources: kind === 'nojs' ? [] : failed.slice(0, 6) }
  } catch (e) {
    return { navigationError: String(e.message).slice(0, 200) }
  } finally {
    await ctx.close()
  }
}

/* ── verdicts ──────────────────────────────────────────────────────────────────────────── */
function verdict(rec) {
  const problems = []
  const raw = rec.raw
  if (raw) {
    if (raw.status !== 200) problems.push(`HTTP ${raw.status}`)
    else {
      if (raw.rootEmpty) problems.push('raw: #root is empty')
      if (!raw.h1s?.length) problems.push('raw: no <h1>')
      if (raw.h1s?.length > 1) problems.push(`raw: ${raw.h1s.length} <h1>`)
      if (!raw.mainTextLen) problems.push('raw: no <main> text')
      if (!raw.canonical) problems.push('raw: no canonical')
      if (raw.ssrPath === null) problems.push('raw: no data-ssr-path')
    }
  }
  const baseline = rec.nojs && !rec.nojs.navigationError ? rec.nojs : null
  for (const k of ['js', 'mobile', 'nojs', 'fault-chunks', 'fault-dictionary', 'fault-all-scripts', 'fault-runtime-error']) {
    const m = rec[k]
    if (!m) continue
    if (m.navigationError) { problems.push(`${k}: ${m.navigationError}`); continue }
    if (m.rootChildren === 0 || m.rootTextLen === 0) problems.push(`${k}: BLANK (root has no content)`)
    else {
      if (!m.h1s.length) problems.push(`${k}: no <h1>`)
      // Reference = the browser's own rendering of the raw HTML with JavaScript off (the raw-HTML regex count also includes hidden panels, so it is only used for "is there content at all").
      const ref = baseline?.mainTextLen || 0
      if (ref && k !== 'nojs' && m.mainTextLen < ref * 0.8) problems.push(`${k}: main text ${m.mainTextLen} vs ${ref} without JavaScript`)
      // A rolling headline word legitimately changes; the stable start of the headline must not.
      const stem = (s) => (s || '').slice(0, 20)
      if (baseline?.h1s?.[0] && m.h1s[0] && stem(m.h1s[0]) !== stem(baseline.h1s[0]) && k !== 'nojs') problems.push(`${k}: <h1> changed after JavaScript ("${baseline.h1s[0].slice(0, 40)}" → "${m.h1s[0].slice(0, 40)}")`)
      if (raw?.htmlLang && m.htmlLang !== raw.htmlLang) problems.push(`${k}: html lang ${raw.htmlLang} → ${m.htmlLang}`)
      if (raw?.canonical && m.canonical !== raw.canonical) problems.push(`${k}: canonical changed`)
    }
    if (m.hydrationErrors?.length && !k.startsWith('fault')) problems.push(`${k}: hydration errors: ${m.hydrationErrors.slice(0, 2).join(' | ').slice(0, 160)}`)
  }
  return problems
}

/* ── sharding and the coverage gate ───────────────────────────────────────────────────── */
const KINDS = ['raw', 'js', 'mobile', 'nojs', 'fault-chunks', 'fault-dictionary', 'fault-all-scripts', 'fault-runtime-error']
/* The conditions a page of this language must have been audited under: exactly what the worker below runs for a page that answers 200. */
const applicable = (lang) => KINDS.filter((k) => k === 'raw' || conditions.has(k) || (faults && k.startsWith('fault-') && (k !== 'fault-dictionary' || Boolean(lang && lang !== 'en'))))
const shardOf = (paths, index, count) => paths.filter((_, i) => i % count === index - 1)
const settings = () => ({ conditions: [...conditions].sort(), faults, exclude: exclude?.source ?? '' })
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/* One hash over every file of the build, so a report from another build can never count. */
function distFingerprint() {
  const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(dist, path.join(e.parentPath, e.name)).replace(/\\/g, '/')).sort()
  const h = crypto.createHash('sha256')
  for (const f of files) h.update(`${f}\0${crypto.createHash('sha256').update(fs.readFileSync(path.join(dist, f))).digest('hex')}\n`)
  return h.digest('hex')
}
function buildRoster(paths) {
  const routes = paths.map((p) => ({ path: p, lang: rawMetrics(fs.readFileSync(path.join(dist, p, 'index.html'), 'utf8')).htmlLang }))
  return { commit, dist: distFingerprint(), settings: settings(), shards: shardCount, total: routes.length, routes }
}

function verifyShards(roster) {
  const failures = []
  const fail = (m) => failures.push(m)
  const paths = roster.routes.map((r) => r.path)
  if (!paths.length) fail('no eligible page in dist')
  if (new Set(paths).size !== paths.length) fail('the list of eligible pages repeats a page')
  try {
    if (!same(JSON.parse(fs.readFileSync(arg('roster', ''), 'utf8')), roster)) fail('the list written by the build job differs from the one rebuilt from dist')
  } catch (e) { fail(`the build job's list cannot be read: ${e.message}`) }

  const files = fs.existsSync(verifyDir) ? fs.readdirSync(verifyDir, { recursive: true }).map(String).filter((f) => f.endsWith('.json')).sort() : []
  const byShard = new Map()
  for (const f of files) {
    try {
      const r = JSON.parse(fs.readFileSync(path.join(verifyDir, f), 'utf8'))
      const id = r.shard?.index
      if (!Number.isInteger(id) || id < 1 || id > shardCount) fail(`${f}: not a report of one of the ${shardCount} shards`)
      else if (byShard.has(id)) fail(`shard ${id}: more than one report`)
      else byShard.set(id, r)
    } catch (e) { fail(`${f}: unreadable report (${e.message})`) }
  }
  const seen = new Map()
  const records = []
  const shards = []
  for (let id = 1; id <= shardCount; id++) {
    const r = byShard.get(id)
    if (!r) { fail(`shard ${id}: no report (failed, cancelled or never ran)`); continue }
    const s = r.shard
    const recs = Array.isArray(r.records) ? r.records : []
    if (s.complete !== true || !r.summary) fail(`shard ${id}: the audit did not finish`)
    if (s.count !== shardCount) fail(`shard ${id}: ran as one of ${s.count} shards, expected ${shardCount}`)
    if (s.commit !== roster.commit) fail(`shard ${id}: commit ${s.commit || '(none)'}, expected ${roster.commit || '(none)'}`)
    if (s.dist !== roster.dist) fail(`shard ${id}: audited a different build`)
    if (!same(s.settings, roster.settings)) fail(`shard ${id}: different conditions or exclusions`)
    if (!same(s.paths, shardOf(paths, id, shardCount))) fail(`shard ${id}: its page list is not the one assigned to it`)
    if (r.summary && (r.summary.affected !== 0 || r.summary.audited !== recs.length)) fail(`shard ${id}: ${r.summary.affected} affected, ${r.summary.audited} audited, ${recs.length} records`)
    for (const rec of recs) {
      if (!seen.has(rec?.path)) seen.set(rec?.path, [])
      seen.get(rec?.path).push(id)
      records.push(rec)
    }
    shards.push({ index: id, audited: recs.length, startedAt: s.startedAt, seconds: s.seconds })
  }

  const eligible = new Map(roster.routes.map((r) => [r.path, r.lang]))
  for (const p of paths) {
    const by = seen.get(p) ?? []
    if (!by.length) fail(`${p}: not audited`)
    else if (by.length > 1) fail(`${p}: audited ${by.length} times (shards ${by.join(', ')})`)
  }
  const passed = Object.fromEntries(KINDS.map((k) => [k, 0]))
  for (const rec of records) {
    if (!eligible.has(rec?.path)) { fail(`${rec?.path}: audited but not eligible`); continue }
    const want = applicable(eligible.get(rec.path))
    const have = KINDS.filter((k) => rec[k])
    for (const k of want.filter((x) => !have.includes(x))) fail(`${rec.path}: ${k} was not run`)
    for (const k of have.filter((x) => !want.includes(x))) fail(`${rec.path}: ${k} does not apply to this page`)
    if (rec.error || !Array.isArray(rec.problems) || rec.problems.length) { fail(`${rec.path}: ${rec.error ?? rec.problems?.join('; ') ?? 'no verdict'}`); continue }
    // The verdict is worked out again from the recorded measurements, so a report cannot simply claim success.
    let again
    try { again = verdict(rec) } catch (e) { again = [`unusable measurements (${e.message})`] }
    if (again.length) fail(`${rec.path}: ${again.join('; ')}`)
    else for (const k of have) passed[k]++
  }
  const expected = Object.fromEntries(KINDS.map((k) => [k, roster.routes.filter((r) => applicable(r.lang).includes(k)).length]))
  if (!same(passed, expected)) fail(`conditions passed ${JSON.stringify(passed)}, expected ${JSON.stringify(expected)}`)
  records.sort((a, b) => String(a?.path).localeCompare(String(b?.path)))
  return { summary: { ok: !failures.length, commit, dist: roster.dist, eligible: paths.length, audited: records.length, distinct: seen.size, settings: roster.settings, expected, passed, shards, failures }, records }
}

/* ── main ──────────────────────────────────────────────────────────────────────────────── */
const eligiblePaths = (await listUrls()).filter((p) => !(exclude && exclude.test(p)))
if (rosterOut) {
  const roster = buildRoster(eligiblePaths)
  fs.writeFileSync(rosterOut, JSON.stringify(roster, null, 1))
  console.log(`${roster.total} eligible pages, ${shardCount} shards of ${Array.from({ length: shardCount }, (_, i) => shardOf(eligiblePaths, i + 1, shardCount).length).join(' + ')}`)
  process.exit(0)
}
if (verifyDir) {
  const result = verifyShards(buildRoster(eligiblePaths))
  if (out) fs.writeFileSync(out, JSON.stringify(result, null, 1))
  console.log(JSON.stringify({ ...result.summary, failures: result.summary.failures.length }, null, 1))
  for (const f of result.summary.failures) console.log(`COVERAGE FAILURE ${f}`)
  process.exit(result.summary.ok ? 0 : 1)
}
const paths = shardArg ? shardOf(eligiblePaths, shardIndex, shardCount) : eligiblePaths
const startedMs = Date.now()
const shard = shardArg ? { index: shardIndex, count: shardCount, commit, dist: distFingerprint(), settings: settings(), paths, startedAt: new Date(startedMs).toISOString(), complete: false } : null
const needBrowser = [...conditions].some((c) => c !== 'raw') || faults
let browser
if (needBrowser) {
  const chromium = await loadPlaywright()
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
}
const records = []
let next = 0
async function worker() {
  while (next < paths.length) {
    const p = paths[next++]
    const rec = { path: p }
    try {
      let html = ''
      if (conditions.has('raw') || needBrowser) {
        const res = await fetch(base + p, { headers: { 'user-agent': GOOGLEBOT }, redirect: 'manual' })
        html = await res.text()
        rec.raw = { status: res.status, location: res.headers.get('location'), xRobots: res.headers.get('x-robots-tag'), bytes: html.length, ...(res.status === 200 ? rawMetrics(html) : {}) }
      }
      const keepJs = entryAndStatics(html)
      if (conditions.has('js')) rec.js = await browserCheck(browser, p, 'js', null, keepJs)
      if (conditions.has('mobile')) rec.mobile = await browserCheck(browser, p, 'mobile', null, keepJs)
      if (conditions.has('nojs')) rec.nojs = await browserCheck(browser, p, 'nojs', null, keepJs)
      if (faults && rec.raw?.status === 200) {
        rec['fault-chunks'] = await browserCheck(browser, p, 'js', 'chunks', keepJs)
        if (rec.raw.htmlLang && rec.raw.htmlLang !== 'en') rec['fault-dictionary'] = await browserCheck(browser, p, 'js', 'dictionary', keepJs)
        rec['fault-all-scripts'] = await browserCheck(browser, p, 'js', 'all-scripts', keepJs)
        rec['fault-runtime-error'] = await browserCheck(browser, p, 'js', 'runtime-error', keepJs)
      }
    } catch (e) { rec.error = String(e.message).slice(0, 200) }
    rec.problems = rec.error ? [rec.error] : verdict(rec)
    records.push(rec)
    // A cancelled shard still leaves evidence of what it did; `complete: false` keeps the gate from accepting it.
    if (shard && out) fs.writeFileSync(out, JSON.stringify({ shard, records }, null, 1))
    console.error(`${rec.problems.length ? '✗' : '✓'} ${p}${rec.problems.length ? '  ' + rec.problems[0] : ''}`)
  }
}
await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker))
if (browser) await browser.close()
records.sort((a, b) => a.path.localeCompare(b.path))

const bad = records.filter((r) => r.problems.length)
const summary = { base, audited: records.length, affected: bad.length, conditions: [...conditions], faults, at: new Date().toISOString() }
if (shard) Object.assign(shard, { complete: records.length === paths.length, seconds: Math.round((Date.now() - startedMs) / 1000) })
if (out) fs.writeFileSync(out, JSON.stringify({ ...(shard ? { shard } : {}), summary, records }, null, 1))
console.log(JSON.stringify(summary))
for (const r of bad) console.log(`AFFECTED ${r.path}\n    ${r.problems.join('\n    ')}`)
process.exit(bad.length ? 1 : 0)
