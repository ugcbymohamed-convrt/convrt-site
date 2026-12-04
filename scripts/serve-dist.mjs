/* A tiny static server for dist/ that answers like the production host: /path → path/index.html, anything else → 404.html with HTTP 404.
     node scripts/serve-dist.mjs [dist] [port]
   Used by CI and by scripts/audit-rendering.mjs runs against a local build. No dependencies. */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve(process.argv[2] ?? 'dist')
const port = Number(process.argv[3] ?? 4871)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain' }

http.createServer((req, res) => {
  const f0 = path.join(dist, decodeURIComponent(req.url.split('?')[0]))
  let f = f0
  if (!f.startsWith(dist)) { res.writeHead(403); return res.end() }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) {
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
    return res.end(fs.readFileSync(path.join(dist, '404.html')))
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
}).listen(port, () => console.error(`Serving ${dist} on http://localhost:${port}`))
