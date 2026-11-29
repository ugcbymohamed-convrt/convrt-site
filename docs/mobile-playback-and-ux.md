# Mobile pass: playback health, fullscreen, menu and layout (Nov 2026)

Technical notes for whoever touches the video players, the mobile menu or the hero headline. No owner decisions or private data here (those are in the private mobile report).

## Video playback health (`src/lib/playback.js`)

Problem: on a real iPhone over LTE the picture sometimes froze on an early frame for 10 to 15 seconds while the audio kept playing and the player still said "playing".
Cloudflare Stream delivers HLS with the **audio as a separate rendition** (about 130 kb/s, 4 s segments) and the video as heavy 60 fps segments, so `playing`, `timeupdate` and `currentTime` (which follow the audio clock) keep advancing while the picture is stalled. The only reliable signal that a picture moves is that frames are **presented** (`requestVideoFrameCallback`, or the decoded-frame counter of `getVideoPlaybackQuality()`).

* `createFreezeDetector` is a pure state machine (unit-tested on a simulated timeline, `tests/playback.test.mjs`): `idle`, `loading` (play requested, no frame yet: the poster stays), `playing`, `buffering`, `frozen` (clock runs, no frame for 2.2 s), `failed`, `paused`.
* `watchPlayback(video)` wires it to the real element. A `play` event starts the watch by itself, so any player that calls `play()` is followed. Recovery is bounded (never a retry loop): (1) compositor nudge plus a re-seek, (2) reload at the same position, then `failed` and a manual play button.
* UI: `useVideoHealth` (in `src/components/ugc/creatorVideo.jsx`) gives `{ status, ready }`; players show a spinner for `loading`/`buffering`/`frozen`, keep the poster until `ready`, and show the play button when autoplay is blocked (`NotAllowedError`).
* Debug: `?videodebug=1` records events and metrics on `window.__convrtVideo` (URL flag only; nothing is stored in the browser).
* Controls that sit over playing video no longer use `backdrop-blur` (a known WebKit cost over a playing video): opaque `bg-black/60` pills.
* `src/lib/hls.js`: hls.js starts from a conservative bandwidth estimate (`startEstimate`, from `navigator.connection` when present) and recovers from fatal errors a bounded number of times. iPhone Safari uses native HLS.
* Off-screen rule: a video never keeps playing off screen. `RotaryStage` guards `play()` with `inViewRef` (a stream that becomes playable after a quick scroll past the stage used to start off screen; measured and fixed).

## Fullscreen (`src/lib/fullscreen.js`, `useFullscreen`, `FullscreenGlyph`)

Every site player has a visitor-initiated fullscreen control: hero and service heroes, founder rotary, case-study phones, Creator Showcase lightbox, Graspo/Elyon phones, Scale creative cards; `/scale` and `/roadmap` through `VslControls`; players with native `controls` (gallery, creator modal, blog) use the browser's own.
Mode is feature-detected, never sniffed: `element` (Fullscreen API on the `<video>`, native controls on for the duration), `ios` (iPhone `webkitEnterFullscreen`, needs metadata, so an unstarted stream is attached first), `none` (no button). Labels: `Full screen` / `Exit full screen` (dictionaries `es`, `fr`, `ar`: `dict-mobile.js`).

## Mobile menu and language selector (`src/components/Nav.jsx`, `LanguageSelector.jsx`)

Portal panel under the header (opaque, `overflow-y-auto`, `overscroll-contain`, safe-area padding, scroll lock, Escape closes and returns focus). Services and Paid Social are collapsed groups (`aria-expanded`, `aria-controls`, `.cv-collapse` grid-rows animation); Organic Social is a direct link. The language control is one collapsible row (globe, "Choose language", current language) with the four languages as plain links and `aria-current`. Desktop navigation is unchanged.

## Rotating headline (`src/lib/useWordSlot.js`)

Below `lg` the slot is as wide as the **current** word (CSS variable `--rw`, measured from a hidden CSS-drawn list that exists only after mount), so the unit "to ___ sell" stays optically centered in every language; at `lg` and above the slot is the widest word as before. The accessible H1 text is unchanged and the server HTML holds only the first word.

## Founder rotary scene (`IndustryShowcase.jsx`)

The scene is centered with flex (`justify-center`, `shrink-0`), not `left-50% + translate`: the old over-wide block anchored differently under `dir="rtl"` and pushed the Arabic composition off screen. Portrait scenes are `180vw` wide on phones, landscape (French) `165vw`.

## Performance notes

* Arabic pages preload the two IBM Plex Sans Arabic weights used above the fold (400, 700) from `vite-plugin-static-routes.js`. Without it the fallback face painted first and the swap shifted the hero (CLS about 0.03 on a throttled run; about 0.005 now).
* `public/clients/tiktok.png` was 3840 px wide (101 KB) for a 96 px slot; it is now 640 px (24 KB).
* `vercel.json`: one-day cache (`stale-while-revalidate`) for `/clients`, `/showcase`, `/portfolio` images. Never HTML, translations or prices.

## Tests

`tests/mobile-pass.test.mjs` (fullscreen mode detection on fake elements, every `<video>` covered, labels, the off-screen playback guard, menu structure, language selector, rotary geometry, headline slot, reviews selector, centered-text coverage, Arabic preload, logo size) and `tests/playback.test.mjs` (the freeze detector).

## Founder Experience on phones (Nov 2026, after the owner's iPhone review)

Below 640 px the three-video rotary is replaced by `MobileFounderStage.jsx`: one video at a time on the lit platform, arrows in the gutters outside the frame, dots and a real "n / total" counter, horizontal swipe (vertical scroll and the seek bar are never taken over), RTL-aware (left arrow = next in Arabic), vertical frames 9:16 (50 vw), landscape (French) 16:9 (66 vw). Only the active video exists: it is keyed by the item, so moving on destroys the stream and removes the element; its `<video>` is created in the browser without a source. Desktop (640 px and up) renders the unchanged `RotaryStage`; `IndustryShowcase` renders both in the server HTML (CSS hides one) and removes the unused one after hydration.

## Fullscreen on a real iPhone: what was wrong

`fullscreenMode` required `video.webkitSupportsFullscreen !== false`. On a real iPhone that property is false until the stream's metadata has loaded, and `useFullscreen` asks once, right after mount, before any source is attached, so the answer was "none" and no button was drawn on any player. Detection now looks for the `webkitEnterFullscreen` method; the tap waits for metadata (attaching the stream first when needed) and falls back from the element API to the video-only API when a browser refuses the first. The hero and phone-stage button is visible before the video starts (`fsAlways`), the `/scale` and `/roadmap` button is permanent, small buttons have 44 px targets.

## Rolling headline word

All locales use the Arabic-approved roll (`.ugc-reel`: clip-path, open horizontally) so a word is never cut to "S" while the slot eases to its width, and the slot is baseline-aligned with clip-path instead of an overflow clip (Safari/WebKit lifted the word above the line: measured 9 px on a phone, 15.7 px on desktop in English, 19 px in Arabic; 0 now in all four languages).

## Stream host fallback (28 Nov 2026, patch 2)

On one network the Stream customer hostname (`customer-…cloudflarestream.com`) answered over IPv4 with a self-signed certificate (`core1.netops.test`; the IPv6 route and other Cloudflare addresses were fine), so every HLS video stayed on its poster; on 27 Nov a resolver had failed on `videodelivery.net` instead. Neither host is reachable on every network, so the shared loader (`src/lib/hls.js`) now tries the customer host and, when it cannot deliver (a media/network error before any data, a manifest load error, or no data for 9 s), the same path on the other host (`src/lib/streamHost.js`: `alternateStreamUrl`, `preferredStreamUrl`). The host that worked is remembered in memory for the visit (never in storage). Plain `<img>` / `<video src>` Stream URLs use `retryOtherHost`. Every player now goes through `attachHls` (Graspo, Elyon, the Scale and Roadmap videos were using hls.js directly); `tests/stream-fallback.test.mjs` fails if a component constructs hls.js itself or names a Stream host. No asset or Cloudflare setting changed.

## Switching videos

* Desktop rotary and hero stages: once the visitor has chosen a video (arrow, swipe, click, dot) the video that comes to the front starts by itself and keeps their sound choice (the sound state is the visitor's, a refused unmuted start falls back to muted). The lightbox keeps muted/volume in memory between videos.
* Phone Founder stage: the device (bezel, glow, platform) never moves; only the screen changes. The outgoing picture (a still of the playing video, or its poster) drifts and dims while the next screen is revealed by a wipe from the arrow's side (mirrored in Arabic): 560 ms, `cubic-bezier(0.32, 0.72, 0, 1)`, transform/clip-path/opacity only. The video element has no black background (WebKit painted it over the poster) and every poster is decoded in advance. The play state is kept across a switch, so no play button flashes.

## Round 3 (29 Nov 2026): blank sections, Showcase, Founder deck, headline

* **Blank lower sections** (`src/lib/useReveal.js`). Sections hid themselves with opacity 0 until their own IntersectionObserver fired, and most started hidden in the server HTML. They stayed blank until the script had hydrated, whenever the observer ran late (busy main thread, momentum scrolling in iOS Safari) or never fired, and faded in only after they were already on screen. Now: server HTML and first client render are visible; only blocks far below the fold are hidden after hydration and they are revealed ahead of arrival (45% of a screen); a block above the fold or already scrolled past is shown at once; three independent triggers (observer, scroll/resize/pageshow/hashchange check, 200 ms sweep while anything is hidden); no viewport, no observer or reduced motion shows everything. `Reveal` (`roadmap/shared.jsx`, Refer & Earn, About, Contact, Roadmap, Pricing, service pages), Services, Testimonials, FAQ, FinalCTA, FreeVideoOffer, HowItWorks, the Scale sections, the Graspo/Elyon case-study sections and `CaseStudyConclusion` all use it. The first-paint entrance keyframe is 500 ms and a stagger never exceeds 120 ms.
* **Creator Showcase.** The library was already poster-only (no `<video>`, no stream until a card is opened). Changes: the first two cards (the first row of a phone) are high priority and from the sixth on posters are low priority; no `backdrop-blur` on cards; touching/hovering/focusing a card, or the first scroll/touch on a good connection (never on data saver or a slow link), warms the player (`warmStream` in `src/lib/hls.js`: the hls.js chunk, not on iPhone, and a preconnect to the video host; no video data).
* **Founder deck** (`MobileFounderStage.jsx`). The phone stage is a stack: the live frame in front, the next and previous frames behind it as dimmed posters. Moving on rotates the deck (`STACK_MS` 640 ms): the front frame swings to the side of its new slot, the card behind it grows forward, the third slips behind to the other side; Arabic mirrors the side with the arrows. One `<video>` exists; it starts in the same tap and the outgoing stream is destroyed at once. Reduced motion switches immediately; a running transition is finished before the next tap starts.
* **Rolling headline** (`src/lib/rollTiming.js`, `UgcHero.jsx`). Below 1024 px a word is held about one second before the existing 640 ms roll (`holdForWord`: 1.0 s, up to 1.7 s for a long phrase, the first word 0.3 s longer). Under 340 px the slot keeps the widest word's width (`useWordSlot`): following the current word re-wrapped the headline and shifted the layout (CLS 0.13 to 0.34 measured at 320 px in es/fr/ar, 0.00 to 0.02 now). Desktop timing is unchanged.

## Performance patch 4 (29 Nov 2026): first paint, image bytes, caching

* **Roadmap / Scale video full screen.** `VslControls` had its own fullscreen code that called `requestFullscreen` / `webkitRequestFullscreen` on the wrapping `div`. On iPhone `div.webkitRequestFullscreen` exists but does nothing and does not throw, so the video-only API (`webkitEnterFullscreen`) was never reached. It now uses `useFullscreen(videoRef)`, the hook every other player uses (touch devices only; the `<video>` itself). Desktop shows no button, as before.
* **Responsive images (`scripts/optimize-images.py`, `src/lib/images.js`, generated `src/content/imageVersions.js`).** Posters of the homepage hero (four languages) and of the homepage client stage get `-w270/-w405/-w540` WebP variants (landscape `-w480/-w720/-w960`); client logos get `-h<N>` WebP variants at 2x and 3x of each height they are drawn at. Originals are untouched and still used elsewhere. The hero phones carry `srcset` + `sizes` (measured image widths); the `<video poster>` is set to the file the `<img>` actually drew (`useChosenPoster`), so a poster is downloaded once. Everything drawn only in the browser (deck back cards, pre-decode) names the variant the browser would pick for the same slot (`posterForSlot`). Logos get accurate `width`/`height` attributes; the CSS sizing is unchanged. The marquee draws each logo three times but the network transfers each file once. After changing or adding an image run `python3 scripts/optimize-images.py` (the test fails when a hash is stale).
* **Versioned URLs and caching.** Every URL built by `images.js` carries `?v=<8 hex of the file's bytes>`. `vercel.json`: versioned image URLs are `max-age=31536000, immutable`; the same paths without `?v` keep one day + `stale-while-revalidate`. HTML, translations, prices and the API are untouched.
* **Hero poster preload.** The inline script in `index.html` (which preloaded the full 540 px file) is gone. `vite-plugin-static-routes.js` writes `<link rel="preload" as="image" fetchpriority="high" imagesrcset imagesizes>` into the prerendered head of `/`, `/es/`, `/fr/`, `/ar/` with exactly the `<img>`'s srcset/sizes, so it is matched and not downloaded twice.
* **Critical CSS (`src/lib/routes/criticalCss.js`).** The single stylesheet (185 KB) blocked first paint and about 80% of it is for other pages. Each prerendered page now inlines the rules whose classes/ids occur in its own HTML (plus every selector it cannot judge, `@font-face`, `@keyframes`) and loads the full file without blocking (`preload` that becomes a stylesheet on load, `<noscript>` fallback). Same rules, same order: the cascade result is unchanged; classes added by scripts after hydration get their rules from the full file. `404.html` keeps the blocking link.
* **Arabic font on other languages.** The footer's native language name «العربية» (`lang="ar"`) made every English, Spanish and French page download IBM Plex Sans Arabic (33 KB, top priority). On non-Arabic pages that label now uses the device's Arabic font (`html:not(:lang(ar)) :lang(ar)`); Arabic pages are unchanged.
* **Language suggestion lookup.** Already after `load` and idle, English pages without a stored choice only; the request is now `priority: 'low'`.
* **Left as it was (would change the design or playback):** the headline slot's width transition and two small colour transitions are non-composited animations; hls.js (about 150 KB, loaded after the hero poster) is needed on Chrome for the autoplaying hero; the entry bundle holds the whole portfolio data file; `/fonts/*` keeps its existing immutable header on unversioned file names.
