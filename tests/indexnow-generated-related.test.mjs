/* Regression: only automatically filled article cards are ignored for notification decisions.
   Never change site HTML, the 60/10 limits, or the full live comparison. */
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { readInventory } from '../scripts/indexnow/inventory.mjs'
import { buildManifest, fullFingerprint, DETECTOR_VERSION } from '../scripts/indexnow/manifest.mjs'
import { diffManifests } from '../scripts/indexnow/diff.mjs'
import { runIndexNow } from '../scripts/indexnow/run.mjs'
import { checkOne } from '../scripts/indexnow/live.mjs'
import { buildReferenceManifest, baselineIsOutdated } from '../scripts/indexnow/reference.mjs'
import { LIMITS } from '../scripts/indexnow/config.mjs'
import { makeDist, baseSpec, apiFetch, liveFetch, combinedFetch } from './helpers/indexnow-site.mjs'

const LOCALES = ['', 'es', 'fr', 'ar']
const prefix = (locale) => locale ? `/${locale}/blog/` : '/blog/'
const route = (locale, slug) => `${prefix(locale)}${slug}`
const card = (href, label = href) => `<li><article><img src="/blog/card.webp" alt="${label}"><h3><a href="${href}">${label}</a></h3><p>Card description: ${label}</p></article></li>`
const section = (cards, extra = '') => `<section aria-labelledby="related-articles"><h2 id="related-articles">Keep reading</h2><ul>${cards.join('')}</ul>${extra}</section>`
const fileFor = (dist, key) => path.join(dist, `${key.slice(1)}/index.html`)
const inject = (dist, key, content) => { const f = fileFor(dist, key); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('</main>', `${content}</main>`)) }
function makeTree(t, { days = 0, pins = ['pin'], fallback = 'initial', body, service, malformed = false, missingSource = false, related = true } = {}) {
  const tree = fs.mkdtempSync(path.join(os.tmpdir(), 'indexnow-related-tree-'))
  t.after(() => fs.rmSync(tree, { recursive: true, force: true }))
  const spec = baseSpec()
  for (const locale of LOCALES) {
    const opts = { lang: locale === 'fr' ? 'fr-FR' : locale || 'en', ...(locale === 'ar' ? { dir: 'rtl' } : {}) }
    for (const slug of ['existing', 'pin', 'pin-two', 'initial', 'replacement']) spec[route(locale, slug)] = { ...opts, ...(slug === 'existing' && body && !locale ? { paragraphs: [body] } : {}) }
    for (let d = 0; d < days; d++) for (let j = 0; j < 5; j++) spec[route(locale, `day-${d}-post-${j}`)] = opts
  }
  if (service) spec['/ugc-video-agency'] = { ...spec['/ugc-video-agency'], paragraphs: [service] }
  const temp = makeDist(spec)
  const dist = path.join(tree, 'dist')
  fs.renameSync(temp, dist)
  for (const locale of LOCALES) {
    if (!missingSource) {
      const src = path.join(tree, 'src', 'content', 'blog', locale)
      fs.mkdirSync(src, { recursive: true })
      fs.writeFileSync(path.join(src, 'existing.md'), `---\nstatus: published\nrelated: [${pins.join(', ')}]\n---\nBody`)
    }
    if (related) {
      const cards = [...pins.map((slug) => card(route(locale, slug))), card(route(locale, fallback))]
      inject(dist, route(locale, 'existing'), section(cards, malformed ? '<p>Unexpected section content</p>' : ''))
    }
  }
  return { tree, dist, inventory: readInventory(dist) }
}
const manifest = (f) => buildManifest(f.inventory)
const changes = (a,b) => diffManifests(manifest(a),manifest(b)).submit
const existingKeys = LOCALES.map(l=>route(l,'existing')).sort()
const t0 = Date.parse('2026-12-27T18:00:00Z')
const noWait = async () => {}

test('all locales: an automatic card swap is not a notification, but full live content still changes', async t => {
  const a = makeTree(t), b = makeTree(t,{fallback:'replacement'})
  assert.deepEqual(changes(a,b), [])
  for (const key of existingKeys) {
    assert.notEqual(fullFingerprint(a.inventory.pages[key]),fullFingerprint(b.inventory.pages[key]))
    assert.equal(manifest(a).pages[key].full,manifest(b).pages[key].full)
    assert.ok(b.inventory.pages[key].curatedRelated.includes(key.replace('existing','pin')))
    const c = await checkOne({url:b.inventory.pages[key].url,key,reason:'updated'},b.inventory.pages,liveFetch(a.dist))
    assert.equal(c.ok,false,'the older live recommendation cards must still fail strict integrity')
    const good = await checkOne({url:b.inventory.pages[key].url,key,reason:'updated'},b.inventory.pages,liveFetch(b.dist))
    assert.equal(good.ok,true)
  }
})

test('explicit curated related link replacement remains a real update in every locale', t => {
  const a=makeTree(t), b=makeTree(t,{pins:['pin-two'],fallback:'replacement'})
  const entries=changes(a,b)
  assert.deepEqual(entries.map(e=>e.key).sort(),existingKeys)
  assert.ok(entries.every(e=>e.reason==='updated'&&e.components.includes('curatedRelated')))
})

test('a previously auto-selected card intentionally pinned is a real editorial change even with identical rendered cards', t => {
  const a=makeTree(t,{pins:[],fallback:'pin'}), b=makeTree(t,{pins:['pin'],related:false})
  // Recreate the same sole card on the after build. The only difference is in frontmatter.
  for (const l of LOCALES) inject(b.dist,route(l,'existing'),section([card(route(l,'pin'))]))
  b.inventory=readInventory(b.dist)
  for (const key of existingKeys) assert.equal(fullFingerprint(a.inventory.pages[key]),fullFingerprint(b.inventory.pages[key]))
  assert.deepEqual(changes(a,b).map(e=>e.key).sort(),existingKeys)
})

test('real article body and P0 service edits remain updates while automatic swaps are ignored',t=>{
  const a=makeTree(t), b=makeTree(t,{fallback:'replacement',body:'Changed editorial body and its recommendation.',service:'Changed service offer text.'})
  const entries=changes(a,b)
  assert.deepEqual(entries.map(e=>e.key).sort(),['/blog/existing','/ugc-video-agency'])
  assert.ok(entries.every(e=>e.reason==='updated'&&e.components.includes('text')))
})

test('unknown markup or missing source is conservative, not a blanket exclusion',t=>{
  for (const opts of [{malformed:true},{missingSource:true}]) {
    const a=makeTree(t,opts), b=makeTree(t,{...opts,fallback:'replacement'})
    assert.deepEqual(changes(a,b).map(e=>e.key).sort(),existingKeys)
  }
  const a=makeTree(t), b=makeTree(t)
  // Same-looking section on a service page has no article source and must never be ignored.
  inject(a.dist,'/ugc-video-agency',section([card('/blog/initial')]))
  inject(b.dist,'/ugc-video-agency',section([card('/blog/replacement')]))
  a.inventory=readInventory(a.dist);b.inventory=readInventory(b.dist)
  assert.deepEqual(changes(a,b).map(e=>e.key),['/ugc-video-agency'])
})

test('baseline migration retains actual pending articles; 60 boundary submits only real new URLs, 80 holds without state advance',async t=>{
  const a=makeTree(t), b=makeTree(t,{days:3,fallback:'replacement'}), c=makeTree(t,{days:4,fallback:'replacement'})
  // Legacy baseline points to the original accepted version (not b or c).
  const baseline=(await runIndexNow({distDir:a.dist,sha:'66e7707',now:()=>t0,fetchImpl:apiFetch(),sleep:noWait})).state
  const old=structuredClone(baseline);old.baseline.manifest.detector=3
  assert.equal(baselineIsOutdated(old),true)
  const rebuilt=buildReferenceManifest('66e7707',{workdir:a.tree})
  assert.equal(rebuilt.detector,DETECTOR_VERSION)
  assert.equal(LIMITS.maxAutoUrls,60);assert.equal(LIMITS.maxAutoRemovals,10)
  const api=apiFetch(), result=await runIndexNow({distDir:b.dist,state:old,sinceManifest:rebuilt,sha:'bbbbbbb',fetchImpl:combinedFetch(api,liveFetch(b.dist)),verifyLive:true,verifyTimeoutMs:0,now:()=>t0+3600000,sleep:noWait})
  assert.equal(result.report.status,'submitted');assert.equal(result.report.submit.length,60)
  assert.ok(result.report.submit.every(e=>e.reason==='new'));assert.equal(api.calls.flatMap(x=>x.body.urlList).length,60)
  const api2=apiFetch(), held=await runIndexNow({distDir:c.dist,state:old,sinceManifest:rebuilt,sha:'ccccccc',fetchImpl:api2,now:()=>t0+3600000,sleep:noWait})
  assert.equal(held.report.status,'held');assert.equal(held.report.submit.length,80);assert.equal(api2.calls.length,0);assert.deepEqual(held.state,old)
})
