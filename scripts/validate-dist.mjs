/* Validates every built page in dist/ (or only some): real route-specific content in the raw HTML, the right locale, canonical and indexing directives.

     node scripts/validate-dist.mjs                      # all routes of ./dist; exit 1 on any problem
     node scripts/validate-dist.mjs --dist ../x/dist --only /ar/case-studies/graspo,/pricing
     node scripts/validate-dist.mjs --write-baseline     # after an INTENTIONAL content change: records each route's text length (tests/fixtures/rendering-baseline.json)

   The production build runs the same checks (vite-plugin-static-routes.js) and fails on any problem; this command exists for CI, the editorial publishing routine, the
   IndexNow workflow (which refuses to announce anything if it fails) and for running by hand. Checks: src/lib/routes/pageIntegrity.js; expectations: src/lib/routes/pageExpectations.js. */
import fs from 'node:fs'
import path from 'node:path'
import { loadBlogContent } from '../vite-plugin-blog.js'
import { selectPublished } from '../src/lib/blog/schema.js'
import { allRoutePaths, routeFile } from '../src/lib/routes/staticRoutes.js'
import { inspectPage } from '../src/lib/routes/pageIntegrity.js'
import { BASELINE_FILE, readBaseline, blogBodies, validateRoute } from '../src/lib/routes/distValidation.js'

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i >= 0 ? process.argv[i + 1] : d }
const dist = path.resolve(arg('dist', 'dist'))
const only = arg('only', '') ? arg('only').split(',') : null
const { analyzed } = loadBlogContent()
const publishedMetas = selectPublished(analyzed.map((a) => a.meta).filter(Boolean))
const bodies = blogBodies(analyzed)
const routes = (only ?? allRoutePaths(publishedMetas))

if (process.argv.includes('--write-baseline')) {
  const out = {}
  for (const p of allRoutePaths(publishedMetas).sort()) {
    const f = path.join(dist, routeFile(p))
    if (!fs.existsSync(f)) continue
    const { mainText } = inspectPage(fs.readFileSync(f, 'utf8'))
    if (!p.includes('/blog/') && mainText.length) out[p] = { mainText: mainText.length }
  }
  fs.mkdirSync(path.dirname(BASELINE_FILE), { recursive: true })
  fs.writeFileSync(BASELINE_FILE, JSON.stringify(out, null, 1) + '\n')
  console.log(`Wrote ${Object.keys(out).length} routes to ${path.relative(process.cwd(), BASELINE_FILE)}`)
  process.exit(0)
}

const baseline = readBaseline()
const problems = []
for (const p of routes) {
  const f = path.join(dist, routeFile(p))
  if (!fs.existsSync(f)) { problems.push(`${p}: no built file (${path.relative(process.cwd(), f)})`); continue }
  problems.push(...validateRoute(p, fs.readFileSync(f, 'utf8'), { publishedMetas, bodies, baseline }))
}
console.log(`${routes.length} routes checked in ${path.relative(process.cwd(), dist) || '.'}: ${problems.length ? `${problems.length} problem(s)` : 'all sound'}`)
for (const m of problems) console.log(`  ✗ ${m}`)
process.exit(problems.length ? 1 : 0)
