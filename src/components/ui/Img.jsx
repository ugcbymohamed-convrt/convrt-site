import { forwardRef } from 'react'

/* THE ONLY WAY TO PUT AN <img> ON A PAGE (tests/image-alt.test.mjs fails on a raw <img> anywhere else in src/).

   Every image is one of two things, and the author has to say which:

     <Img src="…" alt="A gold perfume bottle on a black background." />      informative: the text says what the image shows or does on THIS page
     <Img src="…" decorative="poster of a play button that already names the video" />   decorative or redundant: renders alt="" and the reason is written down

   `decorative` takes a short reason (a string, never rendered). It is how the remaining alt="" images are documented by usage pattern (docs/image-alt-text.md).

   Rules of thumb (docs/image-alt-text.md has the full list):
   - alt describes what the image communicates in context, in the page's language (wrap it in tr(), or take it from the content's own localized field); never a filename, never keyword stuffing.
   - Redundant = the same information is already in an adjacent visible text or in the accessible name of the control that wraps the image (a poster inside "Play video: <title>").
   - A decorative image is never the only carrier of information.

   Missing both throws while the pages are prerendered (the build fails) and, in the browser, falls back to alt="" with a console error in development, so a late-rendered state can never crash a page. */
const Img = forwardRef(function Img({ alt, decorative, ...rest }, ref) {
  if (decorative !== undefined && decorative !== false) {
    if (typeof decorative !== 'string' || !decorative.trim()) fail(rest.src, '`decorative` must be a short reason, e.g. decorative="poster of a named play button"')
    if (alt) fail(rest.src, 'an image cannot have both `alt` text and `decorative`')
    return <img ref={ref} {...rest} alt="" />
  }
  if (typeof alt !== 'string' || !alt.trim()) {
    fail(rest.src, 'give it `alt` text, or `decorative="<reason>"` when it is purely decorative or redundant')
    return <img ref={ref} {...rest} alt="" />
  }
  return <img ref={ref} {...rest} alt={alt} />
})

function fail(src, what) {
  const message = `<Img src="${src ?? ''}">: ${what}`
  if (typeof window === 'undefined') throw new Error(message) // prerender / build: stop here
  if (import.meta.env?.DEV) console.error(message)
}

export default Img
