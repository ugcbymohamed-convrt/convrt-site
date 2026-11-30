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
| Client logo beside its heading | `ourwork/LongTermClients` (Showcase "Long-term clients") | The `<h3>` next to it reads the client name | The heading |
| Creator admin preview | `CreatorAdminPage` (private, noindex) | Preview beside its slot row | The row |

Images that **do** have text now: logos (brand name, localized wording «Logo …»), hero and rotary posters (the video caption), blog covers and body images (required by the blog schema), the Graspo and Elyon gallery posters (18 + 16 posters x 4 languages: what is visible in the frame), the Elyon proof screenshots, Elyon stills, Adscale posters.

## Play controls and other media controls

Every play control is a `<button>` with a specific localized `aria-label` ("Play video: <title>", "Reproducir vídeo: …", "Lire la vidéo : …", «تشغيل الفيديو: …»), and the `<video>` that replaces it keeps the clip's title as its label. Icon-only controls (fullscreen, mute, carousel arrows, tab buttons) were checked in the rendered audit: none is unnamed.

### Video titles (30 Nov 2026 revision)

A title is what a visitor (or a screen reader) uses to choose a clip, so it says what the clip is about. Rules: written after watching frames of the clip and reading its on-screen text; only what is on screen (process, object, topic raised by a headline); no brand unless `approval.brandDisplay`, no creator or guest name, no result, no typed currency amount; one title per clip wherever it appears.

- **Graspo clips (gallery, `/scale` previews, the Arabic Organic page and homepage panel):** `src/content/mediaTitles.js`, keyed by Stream id, four languages, with aliases for the separate MP4 uploads used on `/scale`. `tests/media-titles.test.mjs` fails when a clip loses a language, repeats a title, numbers a clip again ("(4)", "1/4", "creative 2"), or when the Arabic portfolio entries drift from the shared title. Titles are not shown as visible text (layout unchanged); they are the play button's and the player's accessible name.
- **Homepage hero and client panels (English):** `src/content/homeHero.js` and `src/content/portfolio.js`. The hero's Moving-Planner and Creator Reel videos use the same words as their `ugc-hero-1` / `ugc-hero-2` entries (the test compares them by Stream id). The Spanish hero's CONVRT ad has its own Spanish caption.
- **Service-page and Creator Showcase titles:** `src/content/portfolio.js`; the evidence table is `docs/creator-showcase-titles.md`.

### The seven images Bing flagged on `/saas-video-production`

The Bing report names only `/portfolio/saas-creator-1.webp`. The seven are reconstructed from the local production build: the page ships exactly seven `<img alt="">`, all the posters of the "Creator-led videos for software and app brands." gallery; the three hero-stage images carry the hero captions as alt. All seven sit inside a play button with a specific name, so they stay `alt=""`.

| # | Poster (`/portfolio/…`) | What it shows | Play button name (after this revision) | Alt decision |
|---|---|---|---|---|
| 1 | `spokesperson-gal-3.webp` | Bearded man in a cap and plaid shirt filming himself outdoors by a barn, one caption word | Selfie Presenter Outdoors — Online-Security Software Ad. (was "… Captioned Video": vague) | keep `alt=""`: repeats the named video |
| 2 | `spokesperson-hero-1.webp` | Man in a striped shirt seated in a purple-lit room | Presenter Explainer — Writing Tone Software Feature. (unchanged) | keep |
| 3 | `saas-creator-1.webp` | Man at a desk with a laptop and a tablet, "UGC EXAMPLE" watermark | Creator at Desk — File Management App Demo. (unchanged) | keep |
| 4 | `en-josh-saas-1.webp` | A phone camera screen scanning a plate of fruit, sausages and cheese ("SCAN FOOD") | Outdoor Creator — Food-Scanning App Demo. (unchanged) | keep: the name says what the screen shows |
| 5 | `en-milad-saas-1.webp` | Presenter in a dark shirt at a desk with a laptop and a microphone | Presenter — CRM and Company-Management Software Explainer. (the clip says "a CRM platform for your company", company management, project and task tracking) | keep |
| 6 | `creator-10.webp` | Man in a green shirt at a desk with an open book and a laptop | Desk Presenter — Book-Scanning Gadget Demo. (unchanged) | keep |
| 7 | `creator-15.webp` | Bald bearded man in a cabin kitchen | Cabin Skit — Walking and Step-Tracking App Ad. (was "… Captioned Talking Head": wrong, the clip opens as a couple's sofa skit) | keep |

Bing may keep reporting these seven: an empty alt on an image whose button already names the video is correct and is the pattern the W3C recommends for redundant images. What changes for visitors is the quality of the names.

## How the titles were verified (audio included)

Local tools were enough: `ffmpeg` reads each clip's public Stream HLS manifest and writes the first 150 s of audio to a scratch folder; macOS's on-device `SpeechTranscriber` (English, already installed, no permission prompt, nothing uploaded) transcribes it. Transcripts were read for 33 clips: the seven creator clips whose titles were format-only, the other SaaS/UGC clips whose titles were written from frames, the CONVRT ad and all 16 Elyon clips. Titles state the topic, never a figure, a brand or a person. The Arabic Graspo clips were NOT transcribed: the Arabic speech model is not installed on this machine (it would be a system download), so their titles rest on the poster headlines and on-screen Arabic.

## Owner review

- **Seven creator titles are now transcript-verified** (30-day no-alcohol experiment; asbestos-claim eligibility; gig-worker cash advance; creatine chews; rifle sling; tactical earbuds; funded trading challenge). Three of them advertise regulated categories (a legal claim, a cash advance, a trading account); they were already published, but you may want to decide whether they stay public (`creator-05`, a health-screening ad, was put on hold on the same grounds).
- **`ugc-gal-5`** is a bilingual (English and Spanish) actor introducing himself; the data says `languages: ['en']` and carries a TO VERIFY note. The speech is English with a Spanish closing line.
- **Graspo titles were written from the posters' headlines and frames of each clip, not from a transcript.** A native Arabic reader should confirm the five least certain ones; the review packet (English title, Arabic title, the on-screen Arabic and the poster) is `CONVRT/Claude/alt-text-media-audit/arabic-review/`.
- **Elyon gallery names** are invisible accessible names (`MEDIA_TITLES`), written from each clip's transcript; no visible title or card change.
- **Elyon proof screenshots:** the alt texts say what each message reports and no amount; the figures themselves (ROAS 5.28, 3.63 average, nine sales) are the case study's.
- **First-frame stills on `/scale`** stay decorative inside named play buttons.
