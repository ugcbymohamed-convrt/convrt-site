/* FULL SCREEN for the site's own video players, in one place.

   Which API, per browser (feature-detected, never sniffed):
   • 'element'  the standard Fullscreen API on the <video> (Chrome, Edge, Firefox, Safari 16.4+ desktop, iPadOS): the browser shows its own fullscreen player, aspect ratio preserved (vertical and horizontal
                videos letterbox correctly), position and play state kept because it is the same element. The native controls are switched on for the duration (a <video> without `controls` shows none in
                fullscreen) and off again on exit, so the inline design is untouched.
   • 'ios'      iPhone Safari has no element fullscreen for <video>, only `webkitEnterFullscreen()` (the system player: native controls, rotation, pinch, exit gesture). It needs loaded metadata at the moment of the tap
                (the button itself is drawn without it).
   • 'none'     no fullscreen available (the button is not drawn).
   Fullscreen is always started by the visitor's tap, never automatically. */

export function fullscreenMode(video, doc = typeof document !== 'undefined' ? document : null) {
  if (!video || !doc) return 'none'
  if (doc.fullscreenEnabled && typeof video.requestFullscreen === 'function') return 'element'
  if (doc.webkitFullscreenEnabled && typeof video.webkitRequestFullscreen === 'function') return 'element'
  // iPhone Safari (and every iPhone browser, they all use WebKit): the video-only API. Detect the METHOD, never `webkitSupportsFullscreen`: on a real iPhone that property is false until the stream's
  // metadata has loaded (and `useFullscreen` asks once, right after mount, before any source is attached), so testing it hid the button on every player. Metadata is handled when the visitor taps.
  if (typeof video.webkitEnterFullscreen === 'function') return 'ios'
  return 'none'
}

export function isFullscreen(video, doc = document) {
  if (!video) return false
  return doc.fullscreenElement === video || doc.webkitFullscreenElement === video || video.webkitDisplayingFullscreen === true
}

/* Enters fullscreen. Resolves true when requested; false when the browser refused or metadata is not there yet (iPhone). */
export async function enterFullscreen(video, doc = document) {
  const mode = fullscreenMode(video, doc)
  if (mode === 'none') return false
  const ios = () => {
    if (video.readyState < 1 || typeof video.webkitEnterFullscreen !== 'function') return false
    video.webkitEnterFullscreen(); return true
  }
  if (mode === 'ios') { try { return ios() } catch { return false } }
  try {
    video.controls = true
    if (video.requestFullscreen) await video.requestFullscreen()
    else video.webkitRequestFullscreen()
    return true
  } catch {
    video.controls = false
    // some iPhone / iPad builds advertise the element API and then refuse it for a <video>: the video-only API still works
    try { return ios() } catch { return false }
  }
}

export async function exitFullscreen(video, doc = document) {
  try {
    if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) video.webkitExitFullscreen()
    else if (doc.exitFullscreen) await doc.exitFullscreen()
    else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen()
  } catch { /* already out */ }
  video.controls = false
}

/* Events that mean "fullscreen changed" for this video, in every engine. */
export const FULLSCREEN_EVENTS = [
  ['document', 'fullscreenchange'], ['document', 'webkitfullscreenchange'], ['video', 'webkitbeginfullscreen'], ['video', 'webkitendfullscreen'],
]
