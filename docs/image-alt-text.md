# Image alt text and media controls (30 Nov 2026)

Why this exists: Bing's live inspection of `/saas-video-production` flagged seven images (all `alt=""`). This is the site-wide audit that followed, the rules it left behind, and the reasons for every `alt=""` that remains.

## The rule

**Every `<img>` on the site is rendered by `src/components/ui/Img.jsx`.** The author must choose:

```jsx
<Img src="/x.webp" alt={tr('A gold perfume bottle on a black background.')} />            // informative
<Img src="/y.webp" decorative="poster inside a play button named after the video" />  // decorative or redundant: renders alt=""
```

- `decorative` takes a written reason (12+ characters, never rendered). It is how each remaining `alt=""` is documented.
- Neither prop, both props, an empty `alt`, or `decorative` without a reason **fails the prerender (the build stops)**. In the browser the component falls back to `alt=""` and logs in development, so a late-rendered state can never crash a page.
- `tests/image-alt.test.mjs` fails on a raw `<img>` anywhere in `src/`, on an `<Img>` without a choice, on any prerendered page of any locale that ships an `<img>` without an `alt` attribute, and on Graspo gallery posters without a description. `alt=""` is allowed; a missing attribute is not.
- `node scripts/audit-img-alt.mjs dist` lists the counts per route. `node scripts/audit-img-alt-rendered.mjs --base <url> --dist dist --out out.json [--viewport mobile]` loads every route in Chrome (needs `puppeteer-core` and Chrome), scrolls, clicks tabs, filters, "show more", carousel arrows and expanders, and records every image together with the accessible name of the button or link that wraps it.

## Writing alt text

- Say what the image communicates **on this page**, in the page's language (es/fr/ar through the dictionaries; the content's own localized caption where one exists). Short, natural, no filename, no keyword list.
- Describe only what is visible. No names for people, no results, no claims. On-screen text in the frame is not translated or transcribed unless it is the point of the image (the Elyon proof screenshots are WhatsApp messages: their alt says what the message reports).
- Text in an image is the exception that needs its words: the proof screenshots say what each message reports.
- If the wrapping control or an adjacent visible text already says it, the image is redundant: `decorative`, and make sure the control has the specific name.

## Remaining `alt=""` by usage pattern (what to say about a Bing notice)

| Pattern | Where | Why empty | What carries the meaning |
|---|---|---|---|
| Video poster inside a play button | `UgcWork` (service-page galleries), `UgcGallery` (hero/gallery strips), `ourwork/VideoCard` (Creator Showcase), `ScaleCreativeShowcase`, `ScaleHero` (founder poster), `RoadmapVideo` (poster) | The poster repeats a clearly named video; announcing it would read the title twice | The button: `aria-label="Play video: <caption>"` (localized: `tr('Play video:')` + the video's own localized caption). Scale cards of the same client are numbered. After the tap the `<video>` carries the caption as its `aria-label` |
| Back cards of the hero deck | `MobileFounderStage` (cards behind the live frame) | `aria-hidden` duplicates of other videos' posters | The live frame in front (alt = its caption) |
| Layout-preview placeholders | `CreatorVideoStage` fallback portraits and watermark | Shown only while a stage has no approved video, never the real thing | n/a |
| Decorative portrait illustrations | `ugc/illustrations.jsx` (process scenes) | Stylised faces beside text that says everything | The surrounding text |
| Product cutout in an animated scene | `ElyonHeroScene` (`aria-hidden` scene) | Pure motion decoration; the case study text names the client and product | The headline and text |
| Tiny proof thumbnail beside its own label | `ElyonPerformance` (`ProofBadge`, `aria-hidden`) | The label next to it reads "Client-verified via WhatsApp" | The label (the full screenshots are in `ElyonProof` with real alt text) |
| Creator admin preview | `CreatorAdminPage` (private, noindex) | Preview beside its slot row | The row |

Images that **do** have text now: logos (brand name, localized wording «Logo …»), hero and rotary posters (the video caption), blog covers and body images (required by the blog schema), the Graspo gallery posters (18 posters x 4 languages: what is visible in the frame), the Elyon proof screenshots, Elyon stills, Adscale posters.

## Play controls and other media controls

Every play control is a `<button>` with a specific localized `aria-label` ("Play video: …", "Reproducir vídeo: …", "Lire la vidéo : …", «تشغيل الفيديو: …»). The Graspo gallery names its cards "Play video: <category>, n/total" because the owner supplied no per-video titles (never invent one). Icon-only controls (fullscreen, mute, carousel arrows, tab buttons) were checked in the rendered audit for a non-empty accessible name.

## Known gaps for the owner

See the final report of this branch: generic captions ("CONVRT UGC ad example.", "Creator-led UGC ad example 1/2.", "Adscale creative 1-3."), placeholder creator video titles, Graspo gallery titles and the on-screen Arabic text, and the first-frame stills on `/scale`.
