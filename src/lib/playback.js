/* SHARED PLAYBACK HEALTH for every video the site plays itself (hero stage, homepage showcase, galleries, lightbox).

   WHY THIS EXISTS. On a real iPhone over LTE the picture sometimes stayed frozen on an early frame for 10 to 15 seconds while the audio kept playing, and the player showed a normal "playing" state.
   Cloudflare Stream delivers HLS with the AUDIO as a separate rendition (a demuxed `#EXT-X-MEDIA:TYPE=AUDIO` group, about 130 kb/s, 4 s segments) and the video as segments of 0.4 to 1.1 MB at 480p and several
   MB at 1080p (60 fps, up to 9.5 Mb/s peak). Audio can therefore be buffered and playing while the next video segment is still downloading or decoding, and `playing` / `timeupdate` / `currentTime` keep
   advancing because they follow the audio clock. A player that trusts those events reports "playing" for a frozen picture. The only reliable signal that a PICTURE is moving is that frames are being
   presented (requestVideoFrameCallback, or the decoded-frame counter of getVideoPlaybackQuality()).

   WHAT IT DOES. `watchPlayback(video, { onState })` follows the real picture:
   • state 'loading'   a source is attached and play was requested, no frame has been presented yet (the poster stays visible);
   • state 'playing'   frames are being presented;
   • state 'buffering' the browser reports `waiting` / `stalled`, or the clock stopped;
   • state 'frozen'    the clock advances but no new frame was presented for FREEZE_MS (the iPhone symptom). Recovery is attempted a bounded number of times: (1) a compositor nudge and a re-seek to the
                       same position, (2) reload the source at the same position. After that the state is 'failed' and the UI offers a manual play (never an endless retry loop);
   • state 'blocked'   play() was rejected by the browser's autoplay policy (the UI shows the play button).
   The detection logic is a pure function (createFreezeDetector) so it is unit-tested on a simulated timeline (tests/playback.test.mjs); nothing here changes the source, the quality or the autoplay rules. */

export const FREEZE_MS = 2200 // the clock moved, no frame was presented, for this long: the picture is frozen
export const STALL_MS = 1200 // no clock movement while play is wanted: buffering
export const MAX_RECOVERIES = 2
export const RECOVERY_GAP_MS = 4500

/* PURE: feed it one observation per tick; it returns the state it believes in and, when needed, the recovery step to run. No DOM, no timers.
   obs = { t (ms, monotonic), mediaTime (s), frames (presented frame counter, or null when unsupported), paused, readyState, wantPlay } */
export function createFreezeDetector({ freezeMs = FREEZE_MS, stallMs = STALL_MS, maxRecoveries = MAX_RECOVERIES, gapMs = RECOVERY_GAP_MS } = {}) {
  let lastFrames = null, lastFrameT = null, lastTime = null, lastTimeT = null, recoveries = 0, lastRecoveryT = -Infinity, state = 'idle', everFrame = false
  const reset = () => { lastFrames = null; lastFrameT = null; lastTime = null; lastTimeT = null; state = 'idle' }
  return {
    get state() { return state },
    get recoveries() { return recoveries },
    reset,
    observe({ t, mediaTime, frames, paused, readyState, wantPlay = true }) {
      if (paused || !wantPlay) { state = paused && everFrame ? 'paused' : 'idle'; lastTime = mediaTime; lastTimeT = t; lastFrames = frames; lastFrameT = t; return { state, recover: null } }
      if (lastFrames === null) { lastFrames = frames; lastFrameT = t; lastTime = mediaTime; lastTimeT = t }
      const frameAdvanced = frames !== null && frames > lastFrames
      if (frameAdvanced) { lastFrames = frames; lastFrameT = t; everFrame = true }
      const clockMoved = mediaTime - lastTime > 0.25
      if (clockMoved) { lastTime = mediaTime; lastTimeT = t }
      let recover = null
      if (frames === null) {
        // no frame counter (old browser): fall back to the clock and the buffered state
        state = clockMoved || t - lastTimeT < stallMs ? (readyState >= 3 ? 'playing' : 'buffering') : 'buffering'
      } else if (!everFrame && t - lastFrameT < freezeMs * 2) {
        state = 'loading'
      } else if (frameAdvanced || t - lastFrameT < freezeMs) {
        state = readyState >= 3 || frameAdvanced ? 'playing' : 'buffering'
      } else if (!clockMoved && t - lastTimeT >= stallMs) {
        state = 'buffering' // clock and picture both stopped: ordinary buffering, the browser resumes by itself
      } else {
        state = 'frozen' // the clock runs (audio) but the picture does not
        if (recoveries < maxRecoveries && t - lastRecoveryT >= gapMs) { recoveries += 1; lastRecoveryT = t; recover = recoveries === 1 ? 'nudge' : 'reload' }
        else if (recoveries >= maxRecoveries && t - lastRecoveryT >= gapMs) state = 'failed'
      }
      return { state, recover }
    },
  }
}

const rvfc = (v) => typeof v.requestVideoFrameCallback === 'function'
const presentedFrames = (v) => {
  try { const q = v.getVideoPlaybackQuality?.(); return q ? q.totalVideoFrames - q.droppedVideoFrames : null } catch { return null }
}

/* Debug and measurement: `?videodebug=1` records every event and the final metrics on window.__convrtVideo, so a real device or a WebKit run can be inspected. */
const debugOn = () => { try { return typeof window !== 'undefined' && /[?&]videodebug=1/.test(window.location.search) } catch { return false } } // a URL flag only: nothing is stored in the browser
const EVENTS = ['play', 'loadstart', 'loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough', 'playing', 'pause', 'waiting', 'stalled', 'seeking', 'seeked', 'error', 'ended', 'emptied']

/* Starts following `video`. Returns { destroy, state, metrics, markStart }. `onState(state, metrics)` is called only when the state changes. */
export function watchPlayback(video, { onState, id = '' } = {}) {
  if (!video || typeof window === 'undefined') return { destroy() {}, state: () => 'idle', metrics: () => ({}), markStart() {} }
  const det = createFreezeDetector()
  const m = { id, startedAt: 0, firstFrameMs: null, frames: 0, waiting: 0, stalled: 0, frozen: 0, recoveries: 0, rvfc: rvfc(video), events: debugOn() ? [] : null }
  let state = 'idle', destroyed = false, cbId = 0, frameCount = 0, timer = 0, wantPlay = false
  const set = (s) => { if (s !== state) { state = s; onState?.(s, m) } }
  const log = (type) => { if (m.events) { m.events.push([Math.round(performance.now() - m.startedAt), type, +video.currentTime.toFixed(2), video.readyState]) } }

  const onFrame = (_now, meta) => {
    if (destroyed) return
    frameCount += 1; m.frames = frameCount
    if (m.firstFrameMs === null && m.startedAt) { m.firstFrameMs = Math.round(performance.now() - m.startedAt); log('first-frame') }
    if (state !== 'playing' && !video.paused) set('playing')
    void meta
    cbId = video.requestVideoFrameCallback(onFrame)
  }
  if (rvfc(video)) cbId = video.requestVideoFrameCallback(onFrame)

  const handlers = {}
  for (const e of EVENTS) {
    handlers[e] = () => {
      log(e)
      if (e === 'waiting') { m.waiting += 1; if (state === 'playing') set('buffering') }
      if (e === 'stalled') { m.stalled += 1 }
      if (e === 'play' && !wantPlay) api.markStart() // any player that calls play() is followed, without each one having to say so
      if (e === 'pause' || e === 'emptied') { if (video.paused && state !== 'idle') { wantPlay = false; set(video.currentTime > 0 ? 'paused' : 'idle') } }
      if (e === 'error') set('failed')
      if (e === 'playing' && !m.rvfc && state !== 'playing') set('playing') // browsers without frame callbacks: the event is the best signal there is
    }
    video.addEventListener(e, handlers[e])
  }

  const frames = () => (m.rvfc ? frameCount : presentedFrames(video))
  const tick = () => {
    if (destroyed) return
    const { state: s, recover } = det.observe({ t: performance.now(), mediaTime: video.currentTime, frames: frames(), paused: video.paused, readyState: video.readyState, wantPlay })
    if (s === 'frozen') { m.frozen += 1 }
    if (s !== 'paused' && s !== 'idle') set(s === 'loading' && state === 'playing' ? 'playing' : s)
    if (recover) { m.recoveries += 1; log(`recover-${recover}`); runRecovery(recover) }
  }
  const runRecovery = (step) => {
    const at = video.currentTime
    if (step === 'nudge') {
      // the compositor may be holding a stale layer: force a repaint, then re-seek to the same position so the decoder fetches a fresh sync frame
      video.style.transform = 'translateZ(0)'
      void video.offsetHeight
      video.style.transform = ''
      try { video.currentTime = Math.max(0, at - 0.05) } catch { /* not seekable yet */ }
    } else {
      const src = video.currentSrc || video.src
      const wasMuted = video.muted
      if (!src) return
      video.load() // same source, same position: the player restarts its buffers and decoder
      video.muted = wasMuted
      video.addEventListener('loadedmetadata', () => { try { video.currentTime = at } catch { /* ignore */ } video.play?.().catch(() => {}) }, { once: true })
    }
  }
  timer = window.setInterval(tick, 500)

  const api = {
    /* call right after play() is requested: starts the startup clock and the freeze watchdog */
    markStart() { m.startedAt = performance.now(); m.firstFrameMs = null; wantPlay = true; det.reset(); set('loading'); log('start') },
    /* the visitor or the page paused on purpose: stop judging */
    markStop() { wantPlay = false },
    state: () => state,
    metrics: () => ({ ...m, events: m.events ? [...m.events] : null, quality: (() => { try { const q = video.getVideoPlaybackQuality?.(); return q ? { total: q.totalVideoFrames, dropped: q.droppedVideoFrames } : null } catch { return null } })() }),
    destroy() {
      destroyed = true
      window.clearInterval(timer)
      for (const e of EVENTS) video.removeEventListener(e, handlers[e])
      if (cbId && video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(cbId)
      if (m.events) { (window.__convrtVideo ||= []).push(api.metrics()) }
    },
  }
  return api
}

/* Handles a rejected play(): resolves 'blocked' when the browser's autoplay policy refused it (NotAllowedError), so the UI shows the play button instead of pretending to play. */
export function playSafely(video) {
  const p = video.play?.()
  if (!p || typeof p.then !== 'function') return Promise.resolve('playing')
  return p.then(() => 'playing', (err) => (err && err.name === 'NotAllowedError' ? 'blocked' : err && err.name === 'AbortError' ? 'aborted' : 'failed'))
}
