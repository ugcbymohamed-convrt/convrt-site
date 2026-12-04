/* A route's code is a separate chunk (React.lazy). This wrapper remembers each chunk's loader so the browser entry (src/main.jsx) can fetch the
   chunks the CURRENT page needs BEFORE React hydrates the prerendered HTML.

   Why that matters (4 Dec 2026): a lazy chunk that fails to load (a dropped request, a crawler's renderer that skips a resource, a deployment that replaced the file)
   makes React.lazy throw, and an uncaught error unmounts the whole app: the prerendered page, complete in the HTML, was wiped to an empty <div id="root">.
   When the chunks are loaded first and any of them fails, the entry simply never hydrates and the prerendered HTML stays exactly as it was served. */

import { lazy } from 'react'

const loaders = new WeakMap()

export function lazyPage(load) {
  const Component = lazy(load)
  loaders.set(Component, load)
  return Component
}

/* The loader of a component made by lazyPage (undefined for anything else). */
export const loaderOf = (Component) => loaders.get(Component)
