import { useEffect, useRef, useState } from 'react'
import { useVideoHealth } from '../ugc/creatorVideo.jsx'
import { isTouchDevice } from '../../lib/fullscreen.js'

/* ─────────────────────────────────────────────
   Custom VSL controls — replaces the browser's native controls so the
   video no longer dims on hover, and everything is CONVRT lime.

   PROGRESS BAR: purely visual and deliberately non-linear. It moves
   fast at the start and decelerates toward the end (shown = p^0.6),
   so the video feels shorter than it is. It always reaches 100% exactly
   when the video ends. Playback itself is unaffected, and the bar is
   not seekable (typical for a VSL), so the distorted scale never has to
   be mapped back to real time.
───────────────────────────────────────────── */

const LIME = '#d5ff40'
const PROGRESS_EXPONENT = 0.6
const TRACK_HEIGHT = 7 // px — thick enough to read clearly on any video frame

export default function VslControls({ videoRef, containerRef, visible, playing, paused }) {
  const barRef = useRef(null)
  const resumeRef = useRef(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [pipSupported, setPipSupported] = useState(false)
  const [touch, setTouch] = useState(false) // full screen is offered on touch devices only (after mount: the server HTML is identical)
  useEffect(() => { setTouch(isTouchDevice()) }, [])
  const health = useVideoHealth(videoRef, 'vsl', playing) // frames, not the audio clock, decide "playing" (src/lib/playback.js)
  const busy = playing && !paused && (health.status === 'loading' || health.status === 'buffering' || health.status === 'frozen')

  useEffect(() => {
    setPipSupported(typeof document !== 'undefined' && !!document.pictureInPictureEnabled)
  }, [])

  // Non-linear progress bar, written straight to the DOM so it stays smooth.
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    if (!playing) {
      bar.style.transform = 'scaleX(0)'
      return
    }
    let raf = null
    const update = () => {
      const v = videoRef.current
      if (v && v.duration) {
        const p = Math.min(Math.max(v.currentTime / v.duration, 0), 1)
        bar.style.transform = `scaleX(${Math.pow(p, PROGRESS_EXPONENT).toFixed(4)})`
      }
    }
    const loop = () => {
      update()
      raf = requestAnimationFrame(loop)
    }
    update()
    if (!paused) raf = requestAnimationFrame(loop)
    return () => { if (raf != null) cancelAnimationFrame(raf) }
  }, [playing, paused, videoRef])

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement || !!document.webkitFullscreenElement)
    document.addEventListener('fullscreenchange', onChange)
    document.addEventListener('webkitfullscreenchange', onChange)
    const vid = videoRef.current
    const onBegin = () => setIsFullscreen(true)
    const onEnd = () => { setIsFullscreen(false); if (resumeRef.current && vid?.paused) vid.play?.().catch(() => {}); resumeRef.current = false } // iPhone Safari pauses on exit: keep playing
    vid?.addEventListener('webkitbeginfullscreen', onBegin)
    vid?.addEventListener('webkitendfullscreen', onEnd)
    return () => {
      vid?.removeEventListener('webkitbeginfullscreen', onBegin)
      vid?.removeEventListener('webkitendfullscreen', onEnd)
      document.removeEventListener('fullscreenchange', onChange)
      document.removeEventListener('webkitfullscreenchange', onChange)
    }
  }, [])

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) v.play().catch(() => {})
    else v.pause()
  }

  const rewind = () => {
    const v = videoRef.current
    if (v) v.currentTime = Math.max(0, v.currentTime - 10)
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    const next = !muted
    v.muted = next
    setMuted(next)
  }

  const changeVolume = (e) => {
    const v = videoRef.current
    const val = parseFloat(e.target.value)
    setVolume(val)
    if (!v) return
    v.volume = val
    if (val > 0 && muted) { v.muted = false; setMuted(false) }
    if (val === 0 && !muted) { v.muted = true; setMuted(true) }
  }

  const toggleFullscreen = () => {
    const el = containerRef.current
    const v = videoRef.current
    resumeRef.current = !!v && !v.paused
    if (v?.webkitDisplayingFullscreen) {
      v.webkitExitFullscreen?.() // iPhone system player
    } else if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)
    } else if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => { try { v?.webkitEnterFullscreen?.() } catch { /* the video-only player is not available either */ } })
    } else if (el?.webkitRequestFullscreen) {
      el.webkitRequestFullscreen()
    } else if (v?.webkitEnterFullscreen) {
      v.webkitEnterFullscreen() // iOS Safari: video-only fullscreen
    }
  }

  const togglePip = () => {
    const v = videoRef.current
    if (!v) return
    if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {})
    else v.requestPictureInPicture?.().catch(() => {})
  }

  const level = muted ? 0 : volume

  return (
    <>
      {busy && (
        <span role="status" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span aria-hidden="true" className="h-12 w-12 animate-spin rounded-full border-2 border-white/25 border-t-lime motion-reduce:animate-none" />
          <span className="sr-only">Loading video</span>
        </span>
      )}
      {/* Fullscreen: always visible while the video runs, 44 px target, never part of a fade or a hover state */}
      {touch && <div className="absolute left-3 top-3 z-20 flex items-center rounded-full bg-black/60 p-1 md:left-4 md:top-4" style={{ color: LIME }}>
        <IconButton label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFullscreen} size="lg">
          {isFullscreen ? (
            <path d="M6 2v4H2M10 2v4h4M6 14v-4H2M10 14v-4h4" />
          ) : (
            <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
          )}
        </IconButton>
      </div>}
      {/* Top icons — fade with pointer activity */}
      <div
        className="absolute inset-x-0 top-0 z-20 flex items-start justify-between p-3 md:p-4"
        style={{
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.25s ease',
          pointerEvents: visible ? 'auto' : 'none',
        }}
      >
        {/* left slot: PiP only (fades with the other controls); the FULLSCREEN button is outside this fading group so it is always visible while the video runs (touch visitors never see hover or idle states) */}
        <div className={`flex items-center gap-1 rounded-full bg-black/60 p-1 ${touch ? 'ps-[3.25rem] md:ps-[3.5rem]' : ''}`} style={{ color: LIME, visibility: pipSupported ? 'visible' : 'hidden' }}>
          {pipSupported && (
            <IconButton label="Picture in picture" onClick={togglePip}>
              <rect x="1.5" y="3" width="13" height="10" rx="1.5" />
              <rect x="8" y="8" width="5" height="3.5" rx="0.8" fill="currentColor" stroke="none" />
            </IconButton>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-full bg-black/60 p-1 pr-1.5" style={{ color: LIME }}>
          <input
            type="range"
            min="0"
            max="1"
            step="0.02"
            value={level}
            onChange={changeVolume}
            aria-label="Volume"
            className="volume-slider vsl-lime hidden sm:block w-20 cursor-pointer mx-2"
            style={{ background: `linear-gradient(to right, ${LIME} 0%, ${LIME} ${level * 100}%, rgba(255,255,255,0.25) ${level * 100}%, rgba(255,255,255,0.25) 100%)` }}
          />
          <IconButton label={muted || volume === 0 ? 'Unmute' : 'Mute'} onClick={toggleMute}>
            <path d="M2 6v4h2.5L8 13V3L4.5 6H2z" fill="currentColor" />
            {level > 0 && <path d="M10.5 5.5c.9.7 1.3 1.5 1.3 2.5s-.4 1.8-1.3 2.5" />}
            {level > 0.5 && <path d="M12.6 3.5C14 4.6 14.8 6.1 14.8 8s-.8 3.4-2.2 4.5" />}
            {level === 0 && <path d="M10.5 6l4 4M14.5 6l-4 4" />}
          </IconButton>
        </div>
      </div>

      {/* Bottom control strip — pause/play, rewind 10s, mute. Fades with pointer activity. */}
      <div
        className="absolute inset-x-0 z-20 flex items-center gap-0.5 px-2.5 pb-2 pt-12 md:px-3.5"
        style={{
          bottom: TRACK_HEIGHT,
          background: 'linear-gradient(to top, rgba(0,0,0,0.55), rgba(0,0,0,0))',
          color: LIME,
          opacity: visible ? 1 : 0,
          transition: 'opacity 0.25s ease',
          pointerEvents: visible ? 'auto' : 'none',
        }}
      >
        <IconButton label={paused ? 'Play' : 'Pause'} onClick={togglePlay} size="lg">
          {paused ? (
            <path d="M5 3l8 5-8 5V3z" fill="currentColor" />
          ) : (
            <>
              <rect x="3.5" y="3" width="3" height="10" rx="0.8" fill="currentColor" stroke="none" />
              <rect x="9.5" y="3" width="3" height="10" rx="0.8" fill="currentColor" stroke="none" />
            </>
          )}
        </IconButton>
        <IconButton label="Rewind 10 seconds" onClick={rewind} size="lg">
          <path d="M2.8 8a5.2 5.2 0 1 0 1.7-3.8" />
          <path d="M2.6 2v3.2h3.2" />
          <text x="8" y="10.2" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Inter, sans-serif">10</text>
        </IconButton>
        <IconButton label={muted || volume === 0 ? 'Unmute' : 'Mute'} onClick={toggleMute} size="lg">
          <path d="M2 6v4h2.5L8 13V3L4.5 6H2z" fill="currentColor" />
          {level > 0 && <path d="M10.5 5.5c.9.7 1.3 1.5 1.3 2.5s-.4 1.8-1.3 2.5" />}
          {level > 0.5 && <path d="M12.6 3.5C14 4.6 14.8 6.1 14.8 8s-.8 3.4-2.2 4.5" />}
          {level === 0 && <path d="M10.5 6l4 4M14.5 6l-4 4" />}
        </IconButton>
      </div>

      {/* Progress bar — full width at the very bottom, always visible while a video is running */}
      {playing && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-white/20"
          style={{ height: TRACK_HEIGHT }}
        >
          <div
            ref={barRef}
            className="h-full w-full origin-left"
            style={{ background: LIME, transform: 'scaleX(0)', boxShadow: '0 0 14px rgba(213,255,64,0.75)', willChange: 'transform' }}
          />
        </div>
      )}
    </>
  )
}

function IconButton({ label, onClick, children, size = 'md' }) {
  const box = size === 'lg' ? 'h-10 w-10' : 'h-9 w-9'
  const icon = size === 'lg' ? 'h-[22px] w-[22px]' : 'h-[18px] w-[18px]'
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex ${box} items-center justify-center rounded-full transition-colors hover:bg-white/10 active:scale-95`}
    >
      <svg viewBox="0 0 16 16" className={icon} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  )
}
