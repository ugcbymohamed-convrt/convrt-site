import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/* THE WIDTH OF THE ROTATING HEADLINE WORD, measured, so that below the desktop breakpoint the static words and the animated word sit together as ONE centred unit.

   Before: the animated word lived in a slot as wide as the WIDEST word of the set and was centred (or left-aligned) inside it, so a short word like "sell" floated far from "to" and a phrase such as
   « donnent envie. » sat left of the centred line above it. Now the slot is exactly as wide as the CURRENT word (a CSS variable --rw set from here) and eases to the next word's width while the word
   changes, so the line stays centred, the spacing between the words is a normal space, and nothing slides sideways. From the desktop breakpoint up the old fixed slot is kept (desktop is unchanged).

   The words are measured in an invisible, absolutely positioned list drawn by CSS from data attributes (never page text), so the heading's text for search engines and screen readers is unchanged. Nothing is
   measured on the server or in the first client render (the CSS falls back to the FIRST word's own width, which is what the slot is on the first paint), so hydration is identical. Measurements are
   refreshed when the web font arrives, when the container resizes and when the window does. `ref` goes on the list, `width` is the current word's width in px (or undefined before the first measurement). */
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useWordSlot(count, index, key = '') {
  const ref = useRef(null)
  const [widths, setWidths] = useState(null)
  const [narrow, setNarrow] = useState(false) // under 340 px the slot keeps the WIDEST word's width: following the current word re-wrapped the headline on such a screen (its height changed with every word: layout shifts of 0.13 to 0.34 measured at 320 px)
  const [mount, setMount] = useState(false) // the measuring list is drawn only in the browser, after the first render: the prerendered HTML holds only the current word, as before
  useEffect(() => setMount(true), [])
  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    const measure = () => {
      setNarrow(window.innerWidth < 340)
      const next = Array.from(el.children, (c) => Math.ceil(c.getBoundingClientRect().width * 100) / 100)
      setWidths((prev) => (prev && prev.length === next.length && prev.every((w, i) => Math.abs(w - next[i]) < 0.5) ? prev : next))
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(el)
    document.fonts?.ready?.then(measure)
    window.addEventListener('resize', measure)
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure) }
  }, [count, key, mount])
  return { ref, width: narrow && widths?.length ? Math.max(...widths) : widths?.[index], mount }
}
