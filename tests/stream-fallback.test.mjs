// Run with: node --test tests/stream-fallback.test.mjs
// 28 Nov 2026: on one network the Stream customer hostname answered with a self-signed certificate (IPv4 route only), so every video stayed on its poster. Every player now falls back to the other
// Stream host. These tests pin the host helpers, the failover of the shared loader (native path, on a fake element) and that no player bypasses the loader.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { STREAM_HOST, STREAM_ALIAS_HOST, alternateStreamUrl, preferredStreamUrl, markAliasWorking, markPrimaryWorking, retryOtherHost, streamHls } from '../src/lib/streamHost.js'
import { attachHls } from '../src/lib/hls.js'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))

test('host helpers: the same path on the other host, both ways; nothing else is touched', () => {
  const a = streamHls('abc123')
  assert.equal(a, `${STREAM_HOST}/abc123/manifest/video.m3u8`)
  assert.equal(alternateStreamUrl(a), `${STREAM_ALIAS_HOST}/abc123/manifest/video.m3u8`)
  assert.equal(alternateStreamUrl(alternateStreamUrl(a)), a)
  assert.equal(alternateStreamUrl('https://www.convrt.studio/x.mp4'), '', 'a non-Stream URL has no alternate')
  assert.equal(alternateStreamUrl(undefined), '')
  markPrimaryWorking(); assert.equal(preferredStreamUrl(a), a)
  markAliasWorking(); assert.equal(preferredStreamUrl(a), alternateStreamUrl(a), 'once the alias has worked it is tried first for the rest of the visit (memory only)')
  assert.equal(preferredStreamUrl('/local.mp4'), '/local.mp4'); markPrimaryWorking()
})

test('retryOtherHost: an <img> or <video src> that fails is retried once from the other host', () => {
  const el = { dataset: {}, tagName: 'IMG', attrs: { src: `${STREAM_HOST}/id/thumbnails/thumbnail.jpg?time=1s` }, getAttribute(k) { return this.attrs[k] }, set src(v) { this.attrs.src = v } }
  retryOtherHost({ currentTarget: el }); assert.ok(el.attrs.src.startsWith(STREAM_ALIAS_HOST))
  const after = el.attrs.src; retryOtherHost({ currentTarget: el }); assert.equal(el.attrs.src, after, 'only once')
})

test('shared loader, native HLS path: an error before any data switches to the other host once, and a second error does not loop', () => {
  const listeners = {}
  const video = { readyState: 0, src: '', preload: '', canPlayType: () => 'maybe', addEventListener(t, f) { (listeners[t] ||= []).push(f) }, removeEventListener() {}, load() {}, removeAttribute() {} }
  const h = attachHls(video, streamHls('vid1'), {})
  assert.equal(video.src, streamHls('vid1')); assert.equal(h.native, true)
  listeners.error.forEach((f) => f()) // certificate / DNS failure
  assert.equal(video.src, alternateStreamUrl(streamHls('vid1')), 'the other host is tried')
  const alt = video.src
  listeners.error.forEach((f) => f())
  assert.equal(video.src, alt, 'no loop: one fallback per attach')
  h.destroy(); markPrimaryWorking()
})

test('no player bypasses the shared loader: hls.js is only constructed in src/lib/hls.js; Stream hosts are only named in streamHost.js', () => {
  const offenders = []
  for (const f of walk('src').filter((x) => /\.(jsx?|mjs)$/.test(x))) {
    const t = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    if (/new Hls\(/.test(t) && !f.endsWith('src/lib/hls.js')) offenders.push(`${f}: new Hls`)
    if (/^import Hls from 'hls\.js'/m.test(t)) offenders.push(`${f}: static hls.js import`)
    if (/cloudflarestream\.com|videodelivery\.net/.test(t) && !f.endsWith('src/lib/streamHost.js') && !f.endsWith('src/content/portfolio.js')) offenders.push(`${f}: hard-coded Stream host`)
  }
  assert.deepEqual(offenders, [])
})
