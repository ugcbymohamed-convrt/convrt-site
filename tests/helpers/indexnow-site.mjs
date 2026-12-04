/* Synthetic production builds for the IndexNow tests: tiny prerendered sites shaped like the real dist (head tags, header/nav/footer chrome, main content).
   Nothing here touches the network; `liveFetch` and `apiFetch` are mock fetch implementations. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const SITE = 'https://www.convrt.studio'
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

/* o.hollow: the page the content gate must refuse: complete head, EMPTY application root (what Search Console showed on 4 Dec 2026). */
export function pageHtml(route, o = {}) {
  const html = fullPageHtml(route, o)
  return o.hollow ? html.replace(/(<div id="root"[^>]*>)[\s\S]*(<\/div>\s*<\/body>)/, '$1$2') : html
}

function fullPageHtml(route, o = {}) {
  const lang = o.lang ?? 'en'
  const self = route === '/' ? `${SITE}/` : `${SITE}${route.replace(/\/$/, '')}`
  const canonical = o.canonical ?? self
  const hreflang = (o.hreflang ?? []).map(([l, href]) => `<link rel="alternate" hreflang="${l}" href="${href}" />`).join('')
  const ld = o.ld ? `<script type="application/ld+json">${JSON.stringify(o.ld)}</script>` : ''
  const org = `<script type="application/ld+json">${JSON.stringify({ '@type': 'Organization', name: 'CONVRT Studio', url: SITE, description: o.orgDescription ?? 'Creative studio' })}</script>`
  const robots = o.robots ? `<meta name="robots" content="${o.robots}" />` : ''
  const shared = (o.shared ?? ['Ready to scale? Start with a free strategy call.']).map((t) => `<section><p>${esc(t)}</p></section>`).join('')
  return `<!doctype html>
<html lang="${lang}"${o.dir ? ` dir="${o.dir}"` : ''}>
  <head>
    <meta charset="UTF-8" />
    <title>${esc(o.title ?? `Page ${route} | CONVRT`)}</title>
    <meta name="description" content="${esc(o.description ?? `Description of ${route}`)}" />
    ${robots}
    <link rel="canonical" href="${canonical}" />
    ${hreflang}
    <script type="module" crossorigin src="/assets/index-${o.assetHash ?? 'AbC12345'}.js"></script>
    <link rel="stylesheet" href="/assets/index-${o.assetHash ?? 'AbC12345'}.css" />
    <style>.x{color:red}${o.css ?? ''}</style>
    ${o.analytics ? `<script>window.dataLayer=window.dataLayer||[];/* ${o.analytics} */</script>` : ''}
    ${org}${ld}
  </head>
  <body class="bg-canvas">
    <div id="root" data-ssr-path="${route}">
      <header><a href="/" aria-label="CONVRT home">logo</a><nav><a href="/pricing">${esc(o.navLabel ?? 'Pricing')}</a></nav></header>
      <main>
        <h1>${esc(o.h1 ?? `Heading of ${route}`)}</h1>
        ${(o.paragraphs ?? [`Body copy of ${route}.`]).map((t) => `<p>${esc(t)}</p>`).join('\n        ')}
        ${o.alt !== undefined ? `<img src="${o.imgSrc ?? '/portfolio/a.webp'}" alt="${esc(o.alt)}" />` : ''}
        ${o.videoLabel ? `<button aria-label="${esc(o.videoLabel)}">Play</button>` : ''}
        ${shared}
      </main>
      <footer><p>${esc(o.footer ?? 'Footer © CONVRT')}</p></footer>
    </div>
  </body>
</html>
`
}

/* spec: { '/route': pageOptions | null }  → directory (a dist). */
export function makeDist(spec, { extra = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-dist-'))
  for (const [route, o] of Object.entries(spec)) {
    if (o === null) continue
    const file = route === '/' ? 'index.html' : `${route.replace(/^\/|\/$/g, '')}/index.html`
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    fs.writeFileSync(path.join(dir, file), pageHtml(route, o))
  }
  // What production serves next to the pages: a sitemap of every indexable canonical page, and a robots.txt that allows crawling.
  const loc = Object.entries(spec).filter(([r, o]) => o !== null && !String(o.robots ?? '').includes('noindex') && !o.canonical).map(([r]) => (r === '/' ? `${SITE}/` : `${SITE}${r.replace(/\/$/, '')}`))
  fs.writeFileSync(path.join(dir, 'sitemap.xml'), `<?xml version="1.0"?><urlset>${loc.map((u) => `<url><loc>${u}</loc></url>`).join('')}</urlset>`)
  fs.writeFileSync(path.join(dir, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`)
  fs.writeFileSync(path.join(dir, '404.html'), '<html><head><title>Page not found | CONVRT</title><meta name="robots" content="noindex, follow" /></head><body></body></html>')
  for (const [f, content] of Object.entries(extra)) fs.writeFileSync(path.join(dir, f), content)
  return dir
}

export function makeVercel(config = {}) {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-vercel-')), 'vercel.json')
  fs.writeFileSync(f, JSON.stringify(config))
  return f
}

const EN = ['/', '/pricing', '/ugc-video-agency', '/spokesperson-video-production', '/about', '/contact', '/privacy', '/terms']
const LOC = ['/es/', '/es/pricing', '/es/ugc-video-agency', '/es/about', '/es/contact', '/es/privacy', '/es/terms']

/* A 15-page site: 8 English pages, 7 Spanish (enough pages per language for the shared-block rule to apply). */
export function baseSpec(overrides = {}) {
  const spec = {}
  for (const r of EN) spec[r] = { title: `T ${r} | CONVRT`, description: `D ${r}`, h1: `H ${r}`, paragraphs: [`Copy for ${r}.`] }
  for (const r of LOC) spec[r] = { lang: 'es', title: `ES ${r} | CONVRT`, description: `ES D ${r}`, h1: `ES H ${r}`, paragraphs: [`Texto de ${r}.`], shared: ['¿Listo para escalar? Empieza con una llamada gratuita.'], footer: 'Pie © CONVRT' }
  for (const [k, v] of Object.entries(overrides)) spec[k] = v === null ? null : { ...(spec[k] ?? {}), ...v }
  return spec
}

/* Fake production: serves a dist directory under https://www.convrt.studio, honouring simple redirect rules. */
export function liveFetch(dir, { redirects = [] } = {}) {
  return async (url, init = {}) => {
    const u = new URL(url)
    const respond = (status, body = '', headers = {}) => ({ status, ok: status < 400, headers: { get: (k) => headers[k.toLowerCase()] ?? null }, text: async () => body })
    if (u.hostname !== 'www.convrt.studio') throw new Error(`unexpected host ${u.hostname}`)
    const p = u.pathname.length > 1 ? u.pathname.replace(/\/$/, '') : '/'
    const red = redirects.find((r) => r.source === p)
    if (red) return respond(308, '', { location: red.destination })
    const asset = path.join(dir, p.slice(1))
    if (/^\/(robots\.txt|sitemap[^/]*\.xml)$/.test(p)) return fs.existsSync(asset) ? respond(200, fs.readFileSync(asset, 'utf8'), { 'content-type': 'text/plain' }) : respond(404)
    const file = path.join(dir, p === '/' ? 'index.html' : `${p.slice(1)}/index.html`)
    if (fs.existsSync(file)) return respond(200, fs.readFileSync(file, 'utf8'), { 'content-type': 'text/html' })
    return respond(404)
  }
}

/* Fake IndexNow API: `script` is a list of statuses (or {status, headers} / 'timeout' / 'network') consumed in order; the last repeats. */
export function apiFetch(script = [200]) {
  const calls = []
  let i = 0
  const impl = async (url, init) => {
    const step = script[Math.min(i++, script.length - 1)]
    calls.push({ url, body: JSON.parse(init.body), signal: init.signal })
    if (step === 'network') throw new Error('ECONNRESET')
    if (step === 'timeout') return new Promise((_, rej) => init.signal.addEventListener('abort', () => rej(Object.assign(new Error('aborted'), { name: 'AbortError' }))))
    const status = typeof step === 'number' ? step : step.status
    const headers = typeof step === 'number' ? {} : Object.fromEntries(Object.entries(step.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]))
    return { status, ok: status < 400, headers: { get: (k) => headers[k.toLowerCase()] ?? null }, text: async () => '' }
  }
  impl.calls = calls
  return impl
}

/* Route fetch calls: IndexNow API → api mock, everything else → live mock. */
export const combinedFetch = (api, live) => (url, init) => (String(url).startsWith('https://api.indexnow.org/') ? api(url, init) : live(url, init))
