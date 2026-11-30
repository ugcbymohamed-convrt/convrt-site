import { useCallback, useEffect, useRef, useState } from 'react'
import { attachHls } from '../../lib/hls.js'
import { watchPlayback } from '../../lib/playback.js'
import { isTouchDevice, fullscreenMode, isFullscreen, enterFullscreen, exitFullscreen, FULLSCREEN_EVENTS } from '../../lib/fullscreen.js'
import { hlsUrl } from '../../content/portfolio.js'

/* Shared video plumbing for the approved creator videos (hero stage and portfolio). Nothing here renders until an approved video
   exists, and no <video> element, stream or download is created until a component decides one is needed. */

/* Attach an approved item's source to a <video> element. Cloudflare Stream ids play through HLS (hls.js is loaded on demand and
   not at all on Safari/iOS); other items are plain mp4 files. Cleans up on unmount or when the item changes. */
export function useAttachSource(ref, item) {
  useEffect(() => {
    const v = ref.current
    if (!v) return undefined
    if (item.source.cloudflareId) {
      const hls = attachHls(v, hlsUrl(item), { fastStart: true })
      return () => hls.destroy()
    }
    v.src = item.source.mp4
    return () => { v.removeAttribute('src'); v.load() }
  }, [ref, item])
}

/* Visitor preferences that decide whether anything may start by itself: reduced motion and data saver. */
export function useAutoplayAllowed() {
  const [allowed, setAllowed] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const saver = navigator.connection?.saveData === true
    const update = () => setAllowed(!mq?.matches && !saver)
    update()
    mq?.addEventListener?.('change', update)
    return () => mq?.removeEventListener?.('change', update)
  }, [])
  return allowed
}

/* True once the browser is idle after load, so video work never competes with the first paint (LCP is the poster image). */
export function useIdleAfterLoad(timeout = 1500) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let cancelled = false
    const go = () => { if (!cancelled) setIdle(true) }
    const ric = window.requestIdleCallback
    const id = ric ? ric(go, { timeout }) : window.setTimeout(go, 600)
    return () => { cancelled = true; if (ric) window.cancelIdleCallback?.(id); else window.clearTimeout(id) }
  }, [timeout])
  return idle
}

/* The file an <img srcset> actually drew (currentSrc), for a sibling <video poster>: pointing the video at the SAME file means the browser downloads the poster once. `poster` is the object from
   posterImage() (src/lib/images.js). Without variants it is just the plain URL, available on the server too; with them it is known only in the browser (the server HTML has no video poster, the <img> shows it). */
export function useChosenPoster(imgRef, poster) {
  const [chosen, setChosen] = useState(null)
  useEffect(() => {
    if (!poster.srcSet) return undefined
    const img = imgRef.current
    if (!img) return undefined
    const read = () => { if (img.currentSrc) setChosen(img.currentSrc) }
    if (img.complete) read()
    img.addEventListener('load', read)
    return () => img.removeEventListener('load', read)
  }, [imgRef, poster.src, poster.srcSet, poster.sizes])
  return poster.srcSet ? (chosen ?? undefined) : poster.src
}

export const PlayGlyph = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 12 12" className={`ml-0.5 ${className}`} fill="currentColor" aria-hidden="true"><path d="M3 1.8v8.4L10 6z" /></svg>
)
export const PauseGlyph = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="3" height="10" rx="1" /><rect x="9" y="3" width="3" height="10" rx="1" /></svg>
)
export const SoundGlyph = ({ muted, className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 20 20" className={className} fill="none" aria-hidden="true">
    <path d="M4 7v6h3l5 4V3L7 7H4z" fill="currentColor" />
    {muted
      ? <path d="M14.5 7.5l4 4M18.5 7.5l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      : <path d="M14 8c.8.6 1.3 1.3 1.3 2s-.5 1.4-1.3 2M16.6 5.6c1.7 1.2 2.6 2.7 2.6 4.4s-.9 3.2-2.6 4.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />}
  </svg>
)

export const FullscreenGlyph = ({ exit = false, className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {exit
      ? <path d="M7.5 3.5v4h-4M12.5 3.5v4h4M7.5 16.5v-4h-4M12.5 16.5v-4h4" />
      : <path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4" />}
  </svg>
)

/* FULL SCREEN for one <video>: { supported, active, pseudo, toggle }. `ensureStarted()` (optional) is called when the visitor asks for fullscreen before the stream has been attached (nothing loads before a tap),
   and the request is made as soon as metadata exists. After leaving fullscreen a video that was playing keeps playing (iPhone Safari pauses it on exit). Detection happens after mount, so the server
   HTML and the first client render are identical (no button until the browser has been asked).

   FALLBACK (`fallbackRef`, optional): the element that wraps the video AND its custom controls. When the browser cannot or will not enter native fullscreen (an iPhone in-app browser, a refused request, no API at
   all), the same tap expands that element to the whole viewport instead (`enterPseudoFullscreen`), the page behind it locked and its scroll position remembered; leaving puts everything back exactly as it was
   and the visitor lands where they were. The element keeps playing: it is the same <video>, never a second player. Without `fallbackRef` nothing changes. */
const PSEUDO_Z = '2147483000'

function enterPseudoFullscreen(target, video) {
  const undo = []
  const set = (el, props) => {
    const prev = {}
    for (const k of Object.keys(props)) { prev[k] = el.style[k]; el.style[k] = props[k] }
    undo.push(() => { for (const k of Object.keys(prev)) el.style[k] = prev[k] })
  }
  const scrollY = window.scrollY
  const root = document.documentElement
  // 1. the target covers the viewport (dvh follows the phone's collapsing toolbars, vh is the fallback)
  set(target, { position: 'fixed', inset: '0', width: '100%', height: '100vh', maxWidth: 'none', borderRadius: '0', zIndex: PSEUDO_Z, opacity: '1', pointerEvents: 'auto', transform: 'none', background: '#000' })
  if (window.CSS?.supports?.('height', '100dvh')) target.style.height = '100dvh'
  // 2. an ancestor that is transformed, filtered, contained or sits in its own stacking context would make `position: fixed` relative to itself or paint it under the header: neutralise those while open
  for (let el = target.parentElement; el && el !== document.body; el = el.parentElement) {
    const cs = getComputedStyle(el)
    const props = {}
    if (cs.transform !== 'none') props.transform = 'none'
    if (cs.filter !== 'none') props.filter = 'none'
    if (cs.perspective !== 'none') props.perspective = 'none'
    if (cs.willChange !== 'auto') props.willChange = 'auto'
    if (cs.contain !== 'none') props.contain = 'none'
    if (cs.overflow !== 'visible') props.overflow = 'visible'
    if (cs.position !== 'static') props.zIndex = PSEUDO_Z // a positioned ancestor (sticky ones always are a stacking context) would keep the player beneath the sticky site header, whose z-index is higher
    if (Number(cs.opacity) < 1) props.opacity = '1'
    if (Object.keys(props).length) set(el, props)
  }
  // 3. the video fills the screen without cropping (a landscape video letterboxes on a portrait phone)
  set(video, { objectFit: 'contain' })
  // 4. lock the page behind it and remember where the visitor was
  set(document.body, { position: 'fixed', top: `-${scrollY}px`, left: '0', right: '0', width: '100%', overflow: 'hidden' })
  set(root, { overscrollBehavior: 'none' })
  root.setAttribute('data-pseudo-fullscreen', '')
  return () => {
    undo.reverse().forEach((f) => f())
    root.removeAttribute('data-pseudo-fullscreen')
    const prevBehavior = root.style.scrollBehavior
    root.style.scrollBehavior = 'auto'
    window.scrollTo(0, scrollY)
    root.style.scrollBehavior = prevBehavior
  }
}

export function useFullscreen(ref, { ensureStarted, enabled = true, fallbackRef } = {}) {
  const [supported, setSupported] = useState(false)
  const [nativeOn, setNativeOn] = useState(false)
  const [pseudo, setPseudo] = useState(false)
  const wasPlaying = useRef(false)
  const leavePseudo = useRef(null)
  const exitPseudo = useCallback(() => {
    const leave = leavePseudo.current
    if (!leave) return
    leavePseudo.current = null
    leave()
    setPseudo(false)
    const v = ref.current
    if (v) { v.controls = false; if (wasPlaying.current && v.paused) v.play?.().catch(() => {}) }
    wasPlaying.current = false
  }, [ref])
  useEffect(() => {
    const v = ref.current
    if (!v || !enabled) return undefined
    setSupported(isTouchDevice() && (fallbackRef ? true : fullscreenMode(v) !== 'none')) // phones and tablets only; with a fallback a tap always has somewhere to go
    const sync = () => {
      const on = isFullscreen(v)
      setNativeOn(on)
      if (!on) {
        v.controls = false
        if (wasPlaying.current && v.paused) v.play?.().catch(() => {})
        wasPlaying.current = false
      }
    }
    const onKey = (e) => { if (e.key === 'Escape') exitPseudo() }
    document.addEventListener('keydown', onKey)
    const offs = FULLSCREEN_EVENTS.map(([target, name]) => { const el = target === 'document' ? document : v; el.addEventListener(name, sync); return () => el.removeEventListener(name, sync) })
    return () => { offs.forEach((f) => f()); document.removeEventListener('keydown', onKey); exitPseudo() }
  }, [ref, enabled, fallbackRef, exitPseudo])

  const toggle = useCallback(async () => {
    const v = ref.current
    if (!v) return
    if (leavePseudo.current) { exitPseudo(); return }
    if (isFullscreen(v)) { await exitFullscreen(v); return }
    wasPlaying.current = !v.paused
    if (fullscreenMode(v) === 'ios' && v.readyState < 1) {
      ensureStarted?.()
      await new Promise((resolve) => { const done = () => resolve(); v.addEventListener('loadedmetadata', done, { once: true }); window.setTimeout(done, 5000) })
    }
    const entered = await enterFullscreen(v)
    const target = fallbackRef?.current
    if (!entered && target && !leavePseudo.current) { leavePseudo.current = enterPseudoFullscreen(target, v); setPseudo(true) }
  }, [ref, ensureStarted, fallbackRef, exitPseudo])
  return { supported, active: nativeOn || pseudo, pseudo, toggle }
}

/* The loading / buffering / frozen state of one <video> as followed by src/lib/playback.js: { status, markStart, markStop, ready }. `ready` becomes true when a first frame has really been presented
   (the poster stays in front until then), `status` is what the UI should show ('loading', 'buffering', 'frozen', 'playing', 'paused', 'failed', 'idle'). */
export function useVideoHealth(ref, id = '', enabled = true) {
  const [status, setStatus] = useState('idle')
  const [ready, setReady] = useState(false)
  const watcher = useRef(null)
  useEffect(() => {
    const v = ref.current
    if (!v || !enabled) return undefined
    const w = watchPlayback(v, { id, onState: (s) => { setStatus(s); if (s === 'playing') setReady(true) } })
    watcher.current = w
    return () => { w.destroy(); watcher.current = null }
  }, [ref, id, enabled])
  const markStart = useCallback(() => watcher.current?.markStart(), [])
  const markStop = useCallback(() => watcher.current?.markStop(), [])
  const reset = useCallback(() => { setReady(false); setStatus('idle') }, [])
  return { status, ready, markStart, markStop, reset }
}
