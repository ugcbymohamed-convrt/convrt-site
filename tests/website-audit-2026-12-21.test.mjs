// Run with: node --test tests/website-audit-2026-12-21.test.mjs
// Website scroll audit, 21 Dec 2026 (472 public pages, desktop + mobile, EN/ES/FR/AR): two shared-component fixes.
//   1. Long bare source URLs in articles widened 16 article pages on a phone (up to 951 px on a 390 px viewport): article links now wrap anywhere,
//      in the shared article renderer only; links inside tables keep normal wrapping, so a wide table still scrolls inside its own box.
//   2. The service pages' final CTA could look blank on a fast scroll or a jump to the bottom (its reveal started at opacity 0): it now never fades,
//      it only rises into place (transform only), and reduced motion gets no movement.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const code = (p) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

test('article renderer: links wrap anywhere, the destination is untouched, tables keep their own sideways scroll', () => {
  const src = code('src/components/blog/ArticleBody.jsx')
  const link = src.slice(src.indexOf("case 'link':"), src.indexOf('default:', src.indexOf("case 'link':")))
  assert.match(link, /href=\{n\.href\}/, 'the link keeps its original destination')
  assert.match(link, /\[overflow-wrap:anywhere\]/, 'article links may break anywhere, so a long URL cannot widen the page')
  assert.doesNotMatch(link, /overflow-hidden|overflow-x-hidden|truncate|text-ellipsis/, 'the URL is wrapped, never hidden or cut')
  const table = src.slice(src.indexOf('function ScrollTable'))
  assert.match(table, /overflow-x-auto/, 'wide tables still scroll inside their own box')
  assert.match(table, /<table className="[^"]*\[&_a\]:\[overflow-wrap:normal\]/, 'links inside a table keep normal wrapping, so the table scrolls instead of squeezing its columns')
  assert.doesNotMatch(read('src/index.css'), /(html|body)\s*\{[^}]*overflow-x\s*:\s*(hidden|clip)/, 'the page overflow is fixed at its source, not masked on html/body')
})

test('final CTA: shared by the four service templates and never transparent while it reveals', () => {
  for (const page of ['src/UgcVideoAgencyPage.jsx', 'src/SaasVideoPage.jsx', 'src/SpokespersonVideoPage.jsx', 'src/OrganicSocialVideoPage.jsx']) {
    assert.match(read(page), /<UgcFinalCTA\b/, `${page} renders the shared final CTA`)
  }
  const cta = code('src/components/ugc/UgcFinalCTA.jsx')
  assert.match(cta, /<Reveal fade=\{false\}>/, 'the final CTA uses the rise-only reveal')
  assert.equal((cta.match(/<Reveal\b/g) || []).length, 1, 'no other (fading) reveal wraps the CTA content')
})

test('Reveal fade={false}: rise only (no opacity), default unchanged for every other section, reduced motion has no movement', () => {
  const src = code('src/components/roadmap/shared.jsx')
  const reveal = src.slice(src.indexOf('export function Reveal'), src.indexOf('const reducedMotion'))
  assert.match(reveal, /fade = true/, 'other sections keep the existing fade by default')
  assert.match(reveal, /fade \? 'reveal-enter' : 'reveal-rise'/, 'first paint uses the rise-only keyframe when fade is off')
  assert.match(reveal, /fade \? 'transition-\[opacity,transform\]' : 'transition-transform'/, 'only the transform transitions when fade is off')
  assert.match(reveal, /\$\{fade \? 'opacity-0 ' : ''\}translate-y-4/, 'the waiting state is transparent only when fade is on')
  assert.match(reveal, /motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0/, 'reduced motion: final state at once')
  const css = read('src/index.css')
  const kf = css.match(/@keyframes reveal-rise \{([^\n]*)\}/)
  assert.ok(kf, 'reveal-rise keyframe exists')
  assert.doesNotMatch(kf[1], /opacity/, 'the rise keyframe never touches opacity')
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.reveal-enter, \.reveal-rise \{ animation: none; \} \}/, 'reduced motion switches both keyframes off')
})
