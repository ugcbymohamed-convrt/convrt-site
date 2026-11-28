/* WHERE CLOUDFLARE STREAM VIDEOS ARE PLAYED FROM.

   Every video and Stream thumbnail on the site is read from CONVRT's own Stream customer hostname (the `playback.hls` host Cloudflare returns for each video in the dashboard/API)
   instead of the shared videodelivery.net alias. Same videos, same CDN, same CORS (access-control-allow-origin: *), but videodelivery.net is a shared domain that some networks and
   DNS resolvers do not resolve (reproduced 2026-11-27 on a Spanish ISP resolver: videodelivery.net failed to resolve while the customer hostname worked), which left every video
   on its poster. One constant, so a video can never be wired to the other host by accident. */

export const STREAM_HOST = 'https://customer-0hz43gyj10hvd956.cloudflarestream.com'
/* The same videos are also served from Cloudflare's shared alias. Neither host is reachable on every network (28 Nov 2026: on one Spanish network the customer hostname's IP range answered with a
   self-signed "netops.test" certificate, so every video stayed on its poster; on 27 Nov a resolver failed to resolve videodelivery.net). Players therefore try the customer host first and, when it
   cannot deliver, the other one (`attachHls`, `useStreamFallback`); the host that worked is remembered in memory for the rest of the visit (never in storage). */
export const STREAM_ALIAS_HOST = 'https://videodelivery.net'
const otherHost = (host) => (host === STREAM_HOST ? STREAM_ALIAS_HOST : STREAM_HOST)
let preferAlias = false
export const markAliasWorking = () => { preferAlias = true }
export const markPrimaryWorking = () => { preferAlias = false }
/* The same URL on the other host, or '' when it is not a Stream URL. */
export const alternateStreamUrl = (url) => {
  if (typeof url !== 'string') return ''
  for (const h of [STREAM_HOST, STREAM_ALIAS_HOST]) if (url.startsWith(h + '/')) return otherHost(h) + url.slice(h.length)
  return ''
}
/* The URL to try first: the alias once it has proven to work in this visit, otherwise the URL as written. */
export const preferredStreamUrl = (url) => (preferAlias && typeof url === 'string' && url.startsWith(STREAM_HOST + '/') ? alternateStreamUrl(url) : url)

export const streamHls = (id) => `${STREAM_HOST}/${id}/manifest/video.m3u8`
export const streamThumbnail = (id, { time = 0, height = 720 } = {}) => `${STREAM_HOST}/${id}/thumbnails/thumbnail.jpg?time=${time}s&height=${height}`
export const streamIframe = (id) => `${STREAM_HOST}/${id}/iframe`
/* A plain MP4 (HTTP range requests, a 302 to the file): for a short clip played in a <video src> without HLS (the /scale showcase). Downloads must be enabled once per video on Stream. */
export const streamMp4 = (id) => `${STREAM_HOST}/${id}/downloads/default.mp4`
/* onError handler for an <img> or a plain <video src> that points at Stream: retry once from the other host. */
export const retryOtherHost = (e) => {
  const el = e?.currentTarget
  if (!el?.getAttribute || el.dataset?.hostSwap) return
  const alt = alternateStreamUrl(el.getAttribute('src') || '')
  if (!alt) return
  el.dataset.hostSwap = '1'
  el.src = alt
  if (el.tagName === 'VIDEO') el.load()
}
