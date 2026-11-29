/* ─────────────────────────────────────────────
   HLS helper for the homepage videos (Cloudflare Stream, the account's own customer hostname: src/lib/streamHost.js).

   • hls.js is ~540 kB (164 kB gzip). It is imported on demand — never in the
     initial bundle — and not at all on Safari / iOS, which play HLS natively.
   • capLevelToPlayerSize: a ~300 px-wide phone mock no longer pulls the 1080×1920
     rendition on non-retina screens.
   • Short forward buffer (10 s, hard cap 20 s) instead of the 30 s default, so
     looping clips don't pre-download everything.
   • `autoStartLoad: false` attaches the stream without downloading segments until
     `startLoad()` — used for phones that only show their poster.
───────────────────────────────────────────── */

import { alternateStreamUrl, preferredStreamUrl, markAliasWorking, STREAM_ALIAS_HOST, STREAM_HOST } from './streamHost.js'

const NATIVE_HLS = 'application/vnd.apple.mpegurl'
/* How long a stream may stay without any data before the other host is tried (a blackholed connection never errors by itself). */
const NO_DATA_MS = 9000

let libPromise
const loadHls = () => (libPromise ||= import('hls.js').then((m) => m.default))

/* Warm-up for a player that is likely to be needed (a Showcase card is touched, or the page is idle and the connection is good): fetches the hls.js chunk (not on iPhone/iPad, which play HLS natively)
   and opens the connection to the video host, so the tap that follows does not wait for either. It downloads NO video data. Never on a data-saver connection. */
let warmed = false
export function warmStream() {
  if (warmed || typeof document === 'undefined') return
  const conn = navigator.connection
  if (conn?.saveData) return
  warmed = true
  try {
    const link = document.createElement('link'); link.rel = 'preconnect'; link.href = new URL(preferredStreamUrl(`${STREAM_HOST}/warm`)).origin; link.crossOrigin = ''
    document.head.appendChild(link)
  } catch {}
  const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (!iOS) loadHls().catch(() => {})
}

/* @param {HTMLVideoElement} video
   @param {string} src  .m3u8 URL
   @param {{ autoStartLoad?: boolean, onReady?: () => void, fastStart?: boolean }} [opts]
   fastStart: a browser's own HLS player (Safari, and now Chrome too) starts at the LOWEST quality and only steps up after a few
   seconds; hls.js does the same until it has measured the connection. fastStart (1) uses hls.js instead of the browser's native player
   wherever hls.js can run, except on iPhone / iPad where native HLS is the dependable path, and (2) tells hls.js to assume a fast
   connection, so it begins at a high quality (capped to the player size) and steps down at once if the connection is slow.
   @returns {{ startLoad: () => void, destroy: () => void }} */
/* The bandwidth hls.js assumes before it has measured anything (bits per second). A fast connection starts high (the 8 Mb/s that has always been used here, capped to the player's size), but a phone on a slow or
   metered link starts lower and steps UP as soon as the first segments prove the link is faster: the quality is never capped, only the first guess is humbler, so the first picture arrives sooner. */
export function startEstimate(conn = typeof navigator !== 'undefined' ? navigator.connection : undefined) {
  if (!conn) return 8_000_000
  if (conn.saveData) return 1_500_000
  const type = conn.effectiveType
  if (type === 'slow-2g' || type === '2g') return 700_000
  if (type === '3g') return 1_800_000
  const down = Number(conn.downlink)
  if (Number.isFinite(down) && down > 0) return Math.round(Math.min(8, Math.max(1.5, down * 0.8)) * 1_000_000)
  return 5_000_000
}

export function attachHls(video, srcIn, { autoStartLoad = true, onReady, fastStart = false } = {}) {
  let hls = null
  let cancelled = false
  let wantLoad = autoStartLoad
  let src = preferredStreamUrl(srcIn)
  let switched = false // the other host has been tried
  let watchdog = 0

  const iOS = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
  const useNative = video.canPlayType(NATIVE_HLS) && !(fastStart && !iOS)

  // Host fallback: when the first host cannot deliver (certificate/DNS/connection error, or no data at all for NO_DATA_MS), start the same stream from the other host, once.
  const noData = () => !cancelled && video.readyState === 0
  const failover = () => {
    if (switched || cancelled) return false
    const alt = alternateStreamUrl(src)
    if (!alt) return false
    switched = true; src = alt
    if (alt.startsWith(STREAM_ALIAS_HOST)) video.addEventListener('loadedmetadata', markAliasWorking, { once: true })
    restart()
    return true
  }
  const armWatchdog = () => { clearTimeout(watchdog); if (!switched) watchdog = setTimeout(() => { if (noData()) failover() }, NO_DATA_MS) }

  let restart = () => {}

  if (useNative) {
    // Safari / iOS: native HLS. Setting src is what starts the download, so defer it.
    const begin = () => {
      if (cancelled || video.src === src) return
      video.preload = 'auto' // the stream is wanted now (a tap or the idle start): let the browser buffer ahead instead of waiting for play
      if (onReady) video.addEventListener('loadedmetadata', onReady, { once: true })
      video.src = src
      armWatchdog()
    }
    const onError = () => { if (video.readyState === 0 && video.src && !cancelled) failover() }
    video.addEventListener('error', onError)
    restart = () => { video.src = src; video.load(); armWatchdog() }
    if (wantLoad) begin()
    return {
      startLoad: () => { wantLoad = true; begin() },
      destroy: () => { cancelled = true; clearTimeout(watchdog); video.removeEventListener('error', onError) },
      native: true, // the browser's own player: setting the source is synchronous, so a play() right after still runs inside the visitor's tap
    }
  }

  const createHls = (Hls) => {
    hls = new Hls({
      capLevelToPlayerSize: true,
      maxBufferLength: 10,
      maxMaxBufferLength: 20,
      autoStartLoad: wantLoad,
      // the first host gets one attempt and a short time: the other host is the retry
      ...(!switched && alternateStreamUrl(src) ? { manifestLoadPolicy: { default: { maxTimeToFirstByteMs: 6000, maxLoadTimeMs: 9000, timeoutRetry: null, errorRetry: null } } } : {}),
      ...(fastStart ? { abrEwmaDefaultEstimate: startEstimate(), startFragPrefetch: true } : {}),
    })
    // A fatal error used to leave the player silent for good. Bounded recovery (twice, then give up and let the UI show the play button): network errors restart loading, media errors re-attach the decoder.
    let recoveries = 0
    hls.on(Hls.Events.ERROR, (_e, data) => {
      if (!data?.fatal || !hls) return
      if (data.type === Hls.ErrorTypes.NETWORK_ERROR && noData() && failover()) return
      if (recoveries >= 2) return
      recoveries += 1
      if (data.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad(-1)
      else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError()
      else { hls.destroy(); hls = null }
    })
    hls.loadSource(src)
    hls.attachMedia(video)
    if (onReady) hls.on(Hls.Events.MANIFEST_PARSED, onReady)
    if (wantLoad) armWatchdog()
  }

  loadHls().then((Hls) => {
    if (cancelled) return
    if (!Hls.isSupported()) {
      // no Media Source support: fall back to the browser's native player if it has one
      if (video.canPlayType(NATIVE_HLS) && wantLoad) { if (onReady) video.addEventListener('loadedmetadata', onReady, { once: true }); video.src = src }
      return
    }
    restart = () => { const old = hls; hls = null; old?.destroy(); createHls(Hls); if (wantLoad) hls?.startLoad(-1) }
    createHls(Hls)
  })

  return {
    startLoad: () => { wantLoad = true; hls?.startLoad(-1); armWatchdog() },
    destroy: () => { cancelled = true; clearTimeout(watchdog); hls?.destroy(); hls = null },
    native: false, // hls.js: the source is attached a moment later (onReady says when the stream can be played)
  }
}
