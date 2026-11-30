/* Rendered (hydrated) <img> audit: loads every published route in headless Chrome, scrolls the page, then clicks the controls that reveal more
   images (tabs, filters, "show more", carousel arrows, expanders, dialog openers) and records every <img> it ever saw together with the
   accessible name of the control that wraps it.

     node scripts/audit-img-alt-rendered.mjs --base http://localhost:4871 --dist dist --out audit.json [--viewport desktop|mobile] [--only /ar/ugc-video-agency,/pricing]

   Needs puppeteer-core (not a project dependency: `npm i --no-save puppeteer-core`, or set PUPPETEER_CORE=/path/to/node_modules/puppeteer-core)
   and a Chrome/Chromium binary (CHROME_PATH, default: the macOS Google Chrome). Output: one record per distinct image per route. */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { listHtmlFiles, routeOf } from './audit-img-alt.mjs'

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d }
const base = arg('base', 'http://localhost:4871')
const dist = path.resolve(arg('dist', 'dist'))
const out = arg('out', 'rendered-img-audit.json')
const viewport = arg('viewport', 'desktop')
const only = arg('only', '') ? arg('only').split(',') : null
const noClick = process.argv.includes('--no-click')
const chromePath = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const puppeteer = (await import(process.env.PUPPETEER_CORE ? pathToFileURL(path.join(process.env.PUPPETEER_CORE, 'lib/puppeteer/puppeteer-core.js')).href : 'puppeteer-core')).default

const VIEW = viewport === 'mobile' ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: 1280, height: 900 }
const routes = (only ?? listHtmlFiles(dist).map((f) => routeOf(dist, f))).filter((r) => r !== '/404')

/* Runs in the page: every <img> now in the DOM, with the name of the control (button / link) that wraps it. */
function collect() {
  const nameOf = (el) => {
    if (!el) return null
    const lb = el.getAttribute('aria-labelledby')
    if (lb) return lb.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim()
    return (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim()
  }
  return [...document.querySelectorAll('img')].map((img) => {
    const control = img.closest('button, a, [role="button"], [role="link"]')
    const fig = img.closest('figure')
    const r = img.getBoundingClientRect()
    let hidden = false
    for (let e = img; e && e !== document.body; e = e.parentElement) { if (e.getAttribute('aria-hidden') === 'true' || e.hasAttribute('inert')) { hidden = true; break } }
    return {
      src: img.getAttribute('src'),
      hasAlt: img.hasAttribute('alt'),
      alt: img.getAttribute('alt'),
      inPicture: img.parentElement?.tagName === 'PICTURE',
      control: control ? { tag: control.tagName.toLowerCase(), name: nameOf(control), disabled: control.disabled ?? false } : null,
      figcaption: fig?.querySelector('figcaption')?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 160) ?? null,
      ariaHidden: hidden,
      size: [Math.round(r.width), Math.round(r.height)],
      loading: img.getAttribute('loading'),
    }
  })
}

/* Runs in the page: buttons, links and tabs that have no accessible name at all (icon-only controls without aria-label, an image-only link with alt=""). */
function unnamedControls() {
  const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
  const nameOf = (el) => {
    const lb = el.getAttribute('aria-labelledby')
    if (lb) { const t = lb.split(/\s+/).map((id) => text(document.getElementById(id))).join(' ').trim(); if (t) return t }
    const al = el.getAttribute('aria-label')?.trim(); if (al) return al
    if (text(el)) return text(el)
    for (const img of el.querySelectorAll('img')) if (img.getAttribute('alt')?.trim()) return img.getAttribute('alt')
    const t = el.querySelector('svg title'); if (t && text(t)) return text(t)
    return el.getAttribute('title')?.trim() || ''
  }
  return [...document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="link"]')]
    .filter((el) => !el.closest('[aria-hidden="true"], [inert]') && !nameOf(el))
    .map((el) => el.outerHTML.replace(/\s+/g, ' ').slice(0, 220))
}

const CHANGERS = '[role="tab"], button[aria-pressed], button[aria-expanded], [aria-haspopup="dialog"], button[aria-label*="next" i], button[aria-label*="prev" i], button[aria-label*="suivant" i], button[aria-label*="précédent" i], button[aria-label*="siguiente" i], button[aria-label*="anterior" i], button[aria-label*="التالي"], button[aria-label*="السابق"]'
const MORE = /(show|view|see|load)\s+more|voir plus|afficher|mostrar más|ver más|عرض المزيد|المزيد|\bnext\b|\bprevious\b/i

async function auditRoute(browser, route) {
  const page = await browser.newPage()
  await page.setViewport(VIEW)
  // Keep tracking/consent noise out of the run; the audit only needs the DOM.
  await page.setRequestInterception(true)
  page.on('request', (req) => { const u = req.url(); if (!u.startsWith(base) && !/cloudflarestream\.com\/.+thumbnails/.test(u)) req.abort(); else if (/\.(mp4|m3u8|ts)(\?|$)/.test(u)) req.abort(); else req.continue() })
  const seen = new Map()
  const unnamed = new Set()
  const record = async (state) => {
    for (const u of await page.evaluate(unnamedControls)) unnamed.add(u)
    for (const rec of await page.evaluate(collect)) {
      const key = `${rec.src}|${rec.alt}|${rec.control?.name ?? ''}`
      if (!seen.has(key)) seen.set(key, { ...rec, state })
    }
  }
  const errors = []
  const consoleErrors = []
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) consoleErrors.push(m.text().slice(0, 200)) })
  page.on('pageerror', (e) => consoleErrors.push(String(e).slice(0, 200)))
  let hydrationErrors = null
  try {
    const resp = await page.goto(base + route, { waitUntil: 'networkidle2', timeout: 45000 })
    if (!resp || resp.status() !== 200) errors.push(`HTTP ${resp?.status()}`)
    await record('initial')
    // Scroll through the page so lazy / observer-driven sections mount.
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let y = 0; y < height; y += VIEW.height * 0.8) { await page.evaluate((v) => window.scrollTo(0, v), y); await new Promise((r) => setTimeout(r, 120)) }
    await page.evaluate(() => window.scrollTo(0, 0))
    await record('scrolled')
    // Click every state-changing control once (two rounds, so "show more" and tab panels that reveal further controls are reached).
    const clicked = new Set()
    for (let round = 1; round <= (noClick ? 0 : 2); round++) {
      const handles = await page.$$(CHANGERS)
      const moreButtons = await page.$$eval('button', (bs, src) => bs.map((b, i) => [i, b.textContent.replace(/\s+/g, ' ').trim()]).filter(([, t]) => new RegExp(src, 'i').test(t)).map(([i]) => i), MORE.source)
      const all = await page.$$('button')
      for (const i of moreButtons) handles.push(all[i])
      for (const h of handles) {
        const sig = await h.evaluate((el) => `${el.tagName}|${el.getAttribute('aria-label') ?? ''}|${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)}|${el.closest('[id]')?.id ?? ''}`).catch(() => null)
        if (!sig || clicked.has(sig) || /cookie|consent|accept|reject|privacy|menu|language|عربية|español|français|english/i.test(sig)) continue
        clicked.add(sig)
        try {
          await h.evaluate((el) => el.scrollIntoView({ block: 'center' }))
          await h.click({ delay: 20 })
          await new Promise((r) => setTimeout(r, 260))
          await record(`click:${sig.slice(0, 80)}`)
          if (new URL(page.url()).pathname.replace(/\/$/, '') !== route.replace(/\/$/, '') && route !== '/') { await page.goBack({ waitUntil: 'networkidle2' }).catch(() => {}); await record('after-back') }
          // close a dialog if one opened
          await page.keyboard.press('Escape')
        } catch { /* element detached after a re-render: skip */ }
      }
    }
    hydrationErrors = await page.evaluate(() => window.__hydrationErrors ?? null).catch(() => null)
  } catch (e) { errors.push(String(e).slice(0, 200)) }
  await page.close()
  return { route, viewport, errors, consoleErrors, hydrationErrors, unnamedControls: [...unnamed], imgs: [...seen.values()] }
}

const browser = await puppeteer.launch({ executablePath: chromePath, headless: 'new', args: ['--no-sandbox'], protocolTimeout: 240000 })
const results = []
const queue = [...routes]
const worker = async () => { while (queue.length) { const r = queue.shift(); let res = await auditRoute(browser, r); if (res.errors.some((e) => /timed out|Target closed|Navigation/.test(e))) res = await auditRoute(browser, r); results.push(res); console.log(`${r} [${viewport}] imgs=${res.imgs.length} missing=${res.imgs.filter((i) => !i.hasAlt).length} empty=${res.imgs.filter((i) => i.hasAlt && !i.alt.trim()).length}${res.errors.length ? ' ERR ' + res.errors.join('; ') : ''}`) } }
await Promise.all([worker(), worker(), worker(), worker()])
await browser.close()
results.sort((a, b) => a.route.localeCompare(b.route))
fs.writeFileSync(out, JSON.stringify(results, null, 1))
const n = (f) => results.reduce((s, r) => s + r.imgs.filter(f).length, 0)
console.log(`routes: ${results.length}  distinct imgs: ${n(() => true)}  missing alt: ${n((i) => !i.hasAlt)}  alt="": ${n((i) => i.hasAlt && !i.alt.trim())}`)
