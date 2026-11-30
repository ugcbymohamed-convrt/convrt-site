/* Audits every <img> in the prerendered pages of a build (dist/**\/index.html).

     node scripts/audit-img-alt.mjs [distDir] [--json out.json] [--strict]

   For every page it records each <img>: whether the alt attribute is missing, empty (alt="") or has text.
   - missing alt          → always an error (an explicit alt is required, alt="" is allowed for decorative or redundant images)
   - empty alt            → allowed, but listed so the intentional patterns can be reviewed (see docs/image-alt-text.md)
   `--strict` exits 1 when any <img> has no alt attribute at all. Used by tests/image-alt.test.mjs. */
import fs from 'node:fs'
import path from 'node:path'

/* Small HTML tag scanner: returns the attributes of every <img ...> in a document, honouring quoted values that contain ">" and skipping <script>/<style>/comments. */
export function imgTags(html) {
  const out = []
  const stripped = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[\s\S]*?<\/script>/gi, (m) => m.replace(/<img/gi, '<_img')).replace(/<style\b[\s\S]*?<\/style>/gi, '')
  const re = /<img\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi
  let m
  while ((m = re.exec(stripped))) {
    const attrs = {}
    const attrRe = /([^\s"'=<>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g
    let a
    while ((a = attrRe.exec(m[1]))) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? ''
    out.push({ attrs, hasAlt: Object.prototype.hasOwnProperty.call(attrs, 'alt'), raw: m[0], index: m.index })
  }
  return out
}

export function listHtmlFiles(dist) {
  const files = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name === 'index.html' || e.name === '404.html') files.push(p)
    }
  }
  walk(dist)
  return files.sort()
}

export function routeOf(dist, file) {
  const rel = path.relative(dist, file).replace(/\\/g, '/')
  if (rel === '404.html') return '/404'
  const r = '/' + rel.replace(/(^|\/)index\.html$/, '')
  return r === '/' ? '/' : r.replace(/\/$/, '')
}

export function auditDist(dist) {
  const pages = []
  for (const file of listHtmlFiles(dist)) {
    const html = fs.readFileSync(file, 'utf8')
    const imgs = imgTags(html)
    pages.push({
      route: routeOf(dist, file),
      total: imgs.length,
      missing: imgs.filter((i) => !i.hasAlt).map((i) => i.attrs.src ?? '(no src)'),
      empty: imgs.filter((i) => i.hasAlt && i.attrs.alt.trim() === '').map((i) => i.attrs.src ?? '(no src)'),
      described: imgs.filter((i) => i.hasAlt && i.attrs.alt.trim() !== '').map((i) => ({ src: i.attrs.src ?? '(no src)', alt: i.attrs.alt })),
    })
  }
  return pages
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2)
  const jsonAt = args.indexOf('--json')
  const jsonOut = jsonAt >= 0 ? args[jsonAt + 1] : null
  const dist = path.resolve(args.find((a, i) => !a.startsWith('--') && i !== jsonAt + 1) ?? 'dist')
  const pages = auditDist(dist)
  const sum = (k) => pages.reduce((n, p) => n + (Array.isArray(p[k]) ? p[k].length : p[k]), 0)
  console.log(`pages: ${pages.length}  <img>: ${sum('total')}  missing alt: ${sum('missing')}  alt="": ${sum('empty')}  described: ${sum('described')}`)
  for (const p of pages) if (p.missing.length) console.log(`MISSING ${p.route}: ${p.missing.join(', ')}`)
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(pages, null, 1))
  if (args.includes('--strict') && sum('missing')) process.exit(1)
}
