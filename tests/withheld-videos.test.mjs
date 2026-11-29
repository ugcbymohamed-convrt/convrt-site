/* Withheld portfolio videos (on-hold, unlisted, review-held) never reach the public build, while their source records stay untouched
   (vite-plugin-withheld-videos.js). */
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseAst } from 'rollup/parseAst'
import { build } from 'vite'
import { findWithheld, removeRanges } from '../vite-plugin-withheld-videos.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const parser = (c) => parseAst(c)

const FIXTURE = `const OK = { status: 'approved', portfolioUse: true, creatorConsent: true }
const PORTFOLIO_ENTRIES = [
  { id: 'a', source: { cloudflareId: 'aaa' }, poster: '/portfolio/a.webp', approval: { status: 'approved' } },
  {
    id: 'held',
    source: { cloudflareId: 'hhh' },
    poster: '/portfolio/held.webp',
    approval: { status: 'on-hold', holdReason: 'x' },
  },
  { id: 'hidden', source: { cloudflareId: 'uuu' }, poster: '/portfolio/hidden.webp', unlisted: true, approval: OK },
  { id: 'rev', source: { cloudflareId: 'rrr' }, review: 'check', approval: OK },
  { id: 'b', source: { cloudflareId: 'bbb' }, approval: OK },
]`

test('findWithheld: on-hold, unlisted and review-held entries are found, approved ones are not', () => {
  const found = findWithheld(FIXTURE, parser)
  assert.deepEqual(found.map((f) => f.id), ['held', 'hidden', 'rev'])
  assert.deepEqual(found.map((f) => f.streamId), ['hhh', 'uuu', 'rrr'])
  assert.equal(found[0].poster, '/portfolio/held.webp')
})

test('removeRanges: the remaining source is still valid and keeps every other entry', () => {
  const out = removeRanges(FIXTURE, findWithheld(FIXTURE, parser))
  assert.ok(!/held|hidden|rrr|uuu|hhh/.test(out))
  assert.ok(out.includes("id: 'a'") && out.includes("id: 'b'"))
  assert.doesNotThrow(() => parser(out))
  assert.equal(findWithheld(out, parser).length, 0)
})

test('the real source: the two videos withheld until 2026-11-28 are released and published; nothing is withheld at the moment; the mechanism is unchanged', () => {
  const src = read('src/content/portfolio.js')
  assert.ok(src.includes("id: 'creator-05'") && src.includes("id: 'ar-ugc-10'"))
  assert.ok(!src.includes("status: 'on-hold'") && !/unlisted: true,\n/.test(src.split('export const PORTFOLIO')[0].replace(/`unlisted: true`/g, '')), 'no on-hold or unlisted entry is left in the data')
  assert.deepEqual(findWithheld(src, parser), [], 'findWithheld sees nothing to strip from the real source today')
  assert.ok(read('src/content/posterFrames.js').includes('3058e60f87200babb0b6c60606923e1b') && read('src/content/posterFrames.js').includes('0cf5d2139e0769332c053ac71984ca14'), 'their poster frames are kept')
})

const FIXTURE_ID = 'fixture-held-video'
const FIXTURE_STREAM = 'f1f1f1f1f1f1f1f1f1f1f1f1f1f1f1f1'
let tmp, dist
before(async () => {
  // a temporary copy of the project with ONE fixture entry on hold (the real source has none right now), so the build-time filter is proven on a real build
  tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'convrt-withheld-')))
  for (const f of ['src', 'index.html', 'vite.config.js', 'vite-plugin-blog.js', 'vite-plugin-sitemap.js', 'vite-plugin-static-routes.js', 'vite-plugin-withheld-videos.js', 'tailwind.config.js', 'postcss.config.js', 'package.json']) fs.cpSync(path.join(ROOT, f), path.join(tmp, f), { recursive: true })
  fs.mkdirSync(path.join(tmp, 'scripts')); fs.copyFileSync(path.join(ROOT, 'scripts/postcss-rtl-flip.js'), path.join(tmp, 'scripts/postcss-rtl-flip.js'))
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(tmp, 'node_modules'), 'dir')
  const pf = path.join(tmp, 'src/content/portfolio.js')
  const code = fs.readFileSync(pf, 'utf8')
  const entry = `\n  { id: '${FIXTURE_ID}', title: 'Fixture', caption: 'Fixture.', type: 'ugc', source: { cloudflareId: '${FIXTURE_STREAM}' }, poster: '/portfolio/${FIXTURE_ID}.webp', creatorId: 'cv-fixture-creator', approval: { status: 'on-hold', portfolioUse: true, creatorConsent: true, approvedBy: 'test', approvedOn: '2026-01-01' } },`
  fs.writeFileSync(pf, code.replace('const PORTFOLIO_ENTRIES = [', `const PORTFOLIO_ENTRIES = [${entry}`))
  const frames = path.join(tmp, 'src/content/posterFrames.js')
  fs.writeFileSync(frames, fs.readFileSync(frames, 'utf8').replace('export const POSTER_FRAMES = {', `export const POSTER_FRAMES = {\n  '${FIXTURE_STREAM}': 1.5, // portfolio:${FIXTURE_ID}`))
  const pub = path.join(tmp, 'pub')
  fs.mkdirSync(path.join(pub, 'portfolio'), { recursive: true })
  fs.cpSync(path.join(ROOT, 'public', 'fonts'), path.join(pub, 'fonts'), { recursive: true })
  fs.cpSync(path.join(ROOT, 'public', 'blog'), path.join(tmp, 'public', 'blog'), { recursive: true }) // the real articles' images (the blog build checks they exist)
  fs.copyFileSync(path.join(ROOT, 'public/portfolio/home-hero.webp'), path.join(pub, `portfolio/${FIXTURE_ID}.webp`))
  fs.copyFileSync(path.join(ROOT, 'public/portfolio/home-hero.webp'), path.join(pub, 'portfolio/home-hero.webp'))
  dist = path.join(tmp, 'dist')
  await build({ root: tmp, logLevel: 'silent', publicDir: pub, build: { outDir: dist, emptyOutDir: true } })
})
after(() => { if (tmp) fs.rmSync(tmp, { recursive: true, force: true }) })

test('public build: a withheld (on-hold) entry is stripped everywhere: id, creator id, Stream id, poster frame line and poster file', () => {
  const needles = [FIXTURE_ID, FIXTURE_STREAM, 'cv-fixture-creator']
  const hits = []
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name)
      if (f.isDirectory()) walk(p)
      else {
        const text = fs.readFileSync(p, 'latin1')
        for (const n of needles) if (text.includes(n) || f.name.includes(n)) hits.push(`${path.relative(dist, p)} ~ ${n}`)
      }
    }
  }
  walk(dist)
  assert.deepEqual(hits, [])
  assert.ok(fs.existsSync(path.join(dist, 'portfolio/home-hero.webp')), 'approved posters are untouched')
})

test('public build: approved videos are shipped, including the two released on 2026-11-28 (creator-05 and ar-ugc-10) with their original Stream ids', () => {
  const js = fs.readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dist, 'assets', f), 'utf8')).join('\n')
  assert.ok(js.includes('002d9dab913f13496e6513e4a7761ec9'), 'an approved Stream id is present')
  assert.ok(js.includes('3058e60f87200babb0b6c60606923e1b') && js.includes('0cf5d2139e0769332c053ac71984ca14'), 'the two released videos are in the public build')
})
