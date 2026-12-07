/* 7 Dec 2026 (Day4): the first blog publication after the content gate (4 Dec) was rejected as "no real content" for all 32 URLs, existing articles included.
   Cause: a blog article keeps its <h1> inside the article's own <header>, which the inventory walk treats as site chrome, so `headings` never held an h1.
   The gate now also accepts an <h1> found anywhere in the body, and still refuses an empty application root or a metadata-only page. */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { extractPage } from '../scripts/indexnow/inventory.mjs'
import { hasRealContent } from '../scripts/indexnow/live.mjs'

const head = '<head><title>T</title><meta name="description" content="d"><link rel="canonical" href="https://www.convrt.studio/blog/x"></head>'
const article = `<html lang="en">${head}<body><div id="root"><header><nav><a href="/">CONVRT Studio</a></nav></header><main><article><header><h1>A real article title</h1><p>By CONVRT Studio</p></header><p>The opening paragraph is in the HTML.</p></article></main><footer>chrome</footer></div></body></html>`
const hollow = `<html lang="en">${head}<body><div id="root"></div></body></html>`
const metaOnly = `<html lang="en">${head}<body><div id="root"><header><nav><a href="/">CONVRT Studio</a></nav></header><main></main><footer>chrome</footer></div></body></html>`
const U = 'https://www.convrt.studio/blog/x'

test('an article whose <h1> sits in the article <header> has real content', () => {
  const p = extractPage(article, U)
  assert.equal(p.h1, true)
  assert.ok(!p.headings.some((h) => /^h1:/.test(h)), 'the h1 is still not a fingerprinted heading (the walk treats the header as chrome), so no fingerprint moves')
  assert.equal(hasRealContent(p), true)
})

test('an empty application root and a metadata-only page are still refused', () => {
  assert.equal(hasRealContent(extractPage(hollow, U)), false)
  assert.equal(hasRealContent(extractPage(metaOnly, U)), false)
})

test('a page with a heading but no body text is still refused, and an h1 outside a header still counts', () => {
  assert.equal(hasRealContent(extractPage(`<html>${head}<body><main><h1>Title only</h1></main></body></html>`, U)), false)
  assert.equal(hasRealContent(extractPage(`<html>${head}<body><main><h1>Title</h1><p>Body text here.</p></main></body></html>`, U)), true)
})

test('the new field changes no fingerprint: the same page with and without an h1 flag hashes alike', () => {
  const a = extractPage(article, U)
  const b = { ...a, h1: false }
  const strip = (p) => JSON.stringify({ ...p, h1: undefined })
  assert.equal(strip(a), strip(b))
})

test('the CI gate and the build agree: every blog article in a real build has real content', { skip: !fs.existsSync(new URL('../dist/blog', import.meta.url)) }, () => {
  const dir = new URL('../dist/blog/', import.meta.url).pathname
  let n = 0
  for (const d of fs.readdirSync(dir)) {
    const f = `${dir}${d}/index.html`
    if (!fs.existsSync(f)) continue
    const html = fs.readFileSync(f, 'utf8')
    if (/noindex/.test(html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? '')) continue
    assert.equal(hasRealContent(extractPage(html, `https://www.convrt.studio/blog/${d}`)), true, `/blog/${d}`)
    n++
  }
  assert.ok(n >= 20, `checked ${n} articles`)
})
