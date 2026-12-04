/* Compares the manifest of the build that is now live with the last one that was successfully submitted, and decides which URLs to notify.

   URL classes sent to IndexNow (docs: new, updated, deleted AND redirected URLs are all valid notifications):
     new              an indexable canonical page that did not exist (or was not indexable) before
     updated          an indexable page whose own content, metadata, structured data or media description changed
     removed          a previously indexable page that is gone from the build (404)
     redirected       a previously indexable page that is now a permanent redirect
     deindexed        a previously indexable page that is now noindex
     canonicalized    a previously indexable page whose canonical now points elsewhere
   Everything else (noindex pages, duplicates, the 404 shell, shared-chrome edits) is reported but never submitted. */

import { COMPONENTS } from './manifest.mjs'
import { urlKey } from './inventory.mjs'
import { SITE_URL } from './config.mjs'

export function diffManifests(prev, next, { redirects = next.redirects ?? {} } = {}) {
  const submit = []
  const notes = { sharedOnly: [], reclassified: [], ignoredNoindex: 0, unchanged: 0 }
  const seen = new Set()
  const add = (url, reason, key, extra = {}) => {
    if (seen.has(url)) return
    seen.add(url)
    submit.push({ url, reason, key, ...extra })
  }

  for (const [key, n] of Object.entries(next.pages)) {
    const p = prev.pages[key]
    if (n.kind === 'indexable') {
      if (!p || p.kind !== 'indexable') {
        add(n.url, p ? 'new' : 'new', key, p ? { was: p.kind } : {})
        continue
      }
      const changed = COMPONENTS.filter((c) => n.c[c] !== p.c[c])
      // Shared-block reclassification is not a page change. Whether a block counts as "shared" depends on how many OTHER pages carry it, so when
      // new articles add or remove a card on several pages, untouched pages can see their own-part hashes move while everything they show is
      // identical. `full` (own + shared) tells the two apart. Manifests saved before `full` existed fall back to the own-part comparison.
      if (changed.length && n.full && p.full && n.full === p.full) {
        notes.unchanged++
        notes.reclassified.push(key)
      } else if (changed.length) {
        add(n.url, 'updated', key, { components: changed })
        if (p.url && p.url !== n.url) add(p.url, 'canonicalized', key)
      } else {
        notes.unchanged++
        if (n.shared.h !== p.shared.h) notes.sharedOnly.push(key)
      }
    } else if (p?.kind === 'indexable') {
      // Was indexable, no longer is.
      const reason = n.kind === 'noindex' ? 'deindexed' : n.kind === 'alternate' ? 'canonicalized' : 'deindexed'
      add(p.url, reason, key)
    } else {
      notes.ignoredNoindex++
    }
  }
  // Gone from the build entirely, or now a redirect.
  for (const [key, p] of Object.entries(prev.pages)) {
    if (next.pages[key] || p.kind !== 'indexable') continue
    const redirected = Object.keys(redirects).some((s) => urlKey(s) === key)
    add(p.url, redirected ? 'redirected' : 'removed', key)
  }
  // A path that still has a page AND is now covered by a redirect rule is handled by Vercel first: the page is effectively retired.
  for (const [src] of Object.entries(redirects)) {
    const key = urlKey(src)
    const p = prev.pages[key]
    if (p?.kind === 'indexable') add(p.url, 'redirected', key)
  }
  // Redirected URLs that never were pages in prev but are newly redirected need no notice (nothing indexable was there).
  return { submit: submit.filter((s) => s.url?.startsWith(`${SITE_URL}/`)), notes }
}

export const summarize = (d) => {
  const by = {}
  for (const s of d.submit) by[s.reason] = (by[s.reason] ?? 0) + 1
  return by
}
