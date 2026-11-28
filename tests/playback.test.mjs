/* The playback health state machine (src/lib/playback.js), exercised on a simulated timeline: no browser, no network. The scenario that matters is the one seen on iPhone Safari over LTE:
   the audio clock keeps running while no new picture is presented. */
import test from 'node:test'
import assert from 'node:assert/strict'
import { createFreezeDetector, FREEZE_MS, MAX_RECOVERIES, RECOVERY_GAP_MS } from '../src/lib/playback.js'

// a timeline: every 500 ms; `frames(t)` = presented frames, `clock(t)` = media time
function run(det, { until, frames, clock, readyState = () => 4 }) {
  const out = []
  for (let t = 0; t <= until; t += 500) out.push({ t, ...det.observe({ t, mediaTime: clock(t), frames: frames(t), paused: false, readyState: readyState(t), wantPlay: true }) })
  return out
}
const statesOf = (r) => [...new Set(r.map((x) => x.state))]

test('healthy playback: frames advance with the clock, state is playing, no recovery', () => {
  const r = run(createFreezeDetector(), { until: 10000, frames: (t) => Math.floor(t / 33), clock: (t) => t / 1000 })
  assert.equal(r.at(-1).state, 'playing')
  assert.ok(r.every((x) => x.recover === null))
})

test('before the first frame the state is loading, not playing (the poster stays visible)', () => {
  const r = run(createFreezeDetector(), { until: 1500, frames: () => 0, clock: () => 0 })
  assert.deepEqual(statesOf(r), ['loading'])
})

test('THE iPHONE SYMPTOM: the clock (audio) runs but no new frame is presented: after FREEZE_MS the state is frozen and a nudge, then a reload, are requested, then it fails', () => {
  const det = createFreezeDetector()
  const r = run(det, { until: 30000, frames: (t) => (t < 1000 ? Math.floor(t / 33) : 30), clock: (t) => t / 1000 })
  const frozen = r.filter((x) => x.state === 'frozen')
  assert.ok(frozen.length, 'frozen is detected')
  assert.ok(frozen[0].t >= 1000 + FREEZE_MS - 500, 'not before the threshold')
  const steps = r.filter((x) => x.recover).map((x) => x.recover)
  assert.deepEqual(steps, ['nudge', 'reload'], 'a bounded, escalating recovery')
  assert.equal(det.recoveries, MAX_RECOVERIES)
  const gaps = r.filter((x) => x.recover).map((x) => x.t)
  assert.ok(gaps[1] - gaps[0] >= RECOVERY_GAP_MS, 'attempts are spaced out, never a retry loop')
  assert.equal(r.at(-1).state, 'failed', 'after the attempts the UI is handed a manual play')
})

test('frames resume after the nudge: the state returns to playing and no further recovery is requested', () => {
  const det = createFreezeDetector()
  const r = run(det, { until: 20000, frames: (t) => (t < 1000 ? Math.floor(t / 33) : t < 6000 ? 30 : 30 + Math.floor((t - 6000) / 33)), clock: (t) => t / 1000 })
  assert.equal(r.at(-1).state, 'playing')
  assert.equal(det.recoveries, 1)
})

test('ordinary buffering: clock and picture both stop, no recovery (the browser resumes by itself)', () => {
  const det = createFreezeDetector()
  const r = run(det, { until: 12000, frames: (t) => (t < 2000 ? Math.floor(t / 33) : 60), clock: (t) => Math.min(t, 2000) / 1000, readyState: (t) => (t < 2000 ? 4 : 2) })
  assert.ok(statesOf(r).includes('buffering'))
  assert.ok(!statesOf(r).includes('frozen'))
  assert.ok(r.every((x) => x.recover === null))
})

test('a paused video is never judged and never recovered', () => {
  const det = createFreezeDetector()
  for (let t = 0; t < 20000; t += 500) { const o = det.observe({ t, mediaTime: 3, frames: 90, paused: true, readyState: 4, wantPlay: false }); assert.equal(o.recover, null) }
})

test('browsers without a frame counter fall back to the clock and the buffered state', () => {
  const det = createFreezeDetector()
  const r = run(det, { until: 5000, frames: () => null, clock: (t) => t / 1000 })
  assert.equal(r.at(-1).state, 'playing')
  assert.ok(r.every((x) => x.recover === null))
})
