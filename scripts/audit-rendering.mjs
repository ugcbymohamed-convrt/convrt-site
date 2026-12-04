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

   Why it exists (4 Dec 2026): Search Console rendered /ar/case-studies/graspo as a black page. The raw HTML was complete; React removed it after a route chunk failed to
   load, because nothing caught the error. This script measures both halves of that story for every URL and fails (exit 1) on any URL where content is missing or disappears.

   Needs playwright-core (not a project dependency: `npm i --no-save playwright-core`, or PLAYWRIGHT_CORE=/path/to/playwright-core) and a Chromium
   (default: Playwright's own; CHROME_PATH overrides, e.g. the macOS Google Chrome). Output: one JSON record per URL plus a summary on stdout. */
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

/* ── main ──────────────────────────────────────────────────────────────────────────────── */
const paths = (await listUrls()).filter((p) => !(exclude && exclude.test(p)))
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
    console.error(`${rec.problems.length ? '✗' : '✓'} ${p}${rec.problems.length ? '  ' + rec.problems[0] : ''}`)
  }
}
await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker))
if (browser) await browser.close()
records.sort((a, b) => a.path.localeCompare(b.path))

const bad = records.filter((r) => r.problems.length)
const summary = { base, audited: records.length, affected: bad.length, conditions: [...conditions], faults, at: new Date().toISOString() }
if (out) fs.writeFileSync(out, JSON.stringify({ summary, records }, null, 1))
console.log(JSON.stringify(summary))
for (const r of bad) console.log(`AFFECTED ${r.path}\n    ${r.problems.join('\n    ')}`)
process.exit(bad.length ? 1 : 0)
