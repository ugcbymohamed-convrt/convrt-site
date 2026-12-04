/* IndexNow configuration. Everything here is PUBLIC by design: the key is an ownership token that must be readable at KEY_LOCATION
   (docs/indexnow.md). There is no private credential anywhere in this integration. */

export const HOST = 'www.convrt.studio'
export const SITE_URL = `https://${HOST}`

/* The key. 32 lowercase hex characters from a CSPRNG (docs allow 8-128 of a-z A-Z 0-9 -). To rotate: docs/indexnow.md. */
export const KEY = '541cc9825500290a102dcdeafc6a8814'
export const KEY_FILE = `${KEY}.txt` // lives in public/, so Vercel serves it at the site root
export const KEY_LOCATION = `${SITE_URL}/${KEY_FILE}`

/* The global endpoint shares every submission with all participating engines (Bing, Yandex, Naver, Seznam, Yep, Amazon). */
export const ENDPOINT = 'https://api.indexnow.org/indexnow'

export const LIMITS = {
  batchSize: 1000, // protocol maximum is 10,000 per POST; we stay far below it
  timeoutMs: 15000,
  maxAttempts: 4, // 1 try + 3 retries, transient errors only
  baseBackoffMs: 2000, // 2s, 4s, 8s (+ jitter); a Retry-After header wins
  maxBackoffMs: 60000,
  debounceMs: 5 * 60 * 1000, // FAQ: wait at least 5 minutes before resubmitting the same URL
  maxAutoUrls: 60, // THE approval threshold (owner decision 4 Dec 2026, was 30, then 40): up to this many verified URLs in the whole pending batch are sent automatically; more is HELD for `approve_large`. A held batch is never split. 60 = a normal publishing day: 5 articles x 4 languages (20 new) plus up to 40 reciprocal related-link edits.
  maxAutoRemovals: 10, // deleted / redirected / de-indexed / canonical-moved URLs: more than this in one batch is unexpected (a broken deploy looks like this) and is HELD even when the total is under maxAutoUrls
  sharedMinPages: 6, // a block identical on at least this many pages of one language counts as shared chrome, not page content
}

/* Query parameters that never identify a page (tracking). A URL carrying ANY query or fragment is rejected outright; this list only explains the rejection. */
export const TRACKING_PARAMS = /^(utm_|fbclid|gclid|msclkid|mc_|ref$|_hs)/i
