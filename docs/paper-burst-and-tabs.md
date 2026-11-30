# Graspo hero paper burst and two-row gallery tabs (30 Nov 2026)

## Paper burst (`src/components/graspo/GraspoHeroScene.jsx`, `GraspoHero.jsx`)
Owner brief (30 Nov, revised 1 Dec 2026): the small paper movement was "not premium"; it must be a spectacular scroll-down animation with papers flying all over the black frame, and it must END (a gentle fade of every page); every piece must be a whole A4 page (no triangles/shards), keep the CMYK colour bar at the bottom of each page; the same on desktop, bursting from the right-hand side where the papers used to be.
- **The cast:** 26 whole A4 sheets (210 x 297): 14 **far** (z-0, behind the copy, small, ending at 10-22 % opacity so the grey paragraph keeps its contrast) and 12 **near** (z-20, in front, larger; they cross the screen in flight and land half cropped against the left/right edges). Every sheet, and the stack's top sheet, carries the CMYK bar (`CmykBar`, sized in percent); some also have crop marks or a lime swatch. A lime flash and one ring leave the stack at the burst.
- **Where it starts:** phones and tablets (below 1280 px): the stack under the hero buttons (`GraspoPile`, in the text column, `xl:hidden`). Desktop (1280 px and up): `DesktopPile`, the bottom of the right-hand margin (inline `left: calc((3 * 100% + 960px) / 4)`, so it is not mirrored in Arabic), and the in-flow stack is hidden, so the desktop hero keeps its compact height. The scene reads whichever stack is visible (`getClientRects().length`).
- **Scroll model:** its own viewport-gated driver (IntersectionObserver on the hero, scroll listeners only while it is near the screen). Progress p = 0 when the visible stack's top is at 95 % of the screen height, 1 at 10 %. The burst runs from p 0.10 to 0.88 (per-sheet delays); **the whole scene (flying sheets and the spent stack) fades out smoothly from p 0.56 to 0.98**, and sheets are `visibility: hidden` once faded, so nothing stays on the page. Scrolling back replays it. Verified at 390, 768, 1100, 1280, 1440 and 1920 px in English and Arabic: 26 sheets visible at the peak, 0 after the end.
- **Phones** (hero narrower than 700 px): near sheets are smaller and land further out so the copy and buttons stay clear.
- Cheap by construction: transforms and opacity only, no filter/blur/canvas/image, imperative writes from one rAF per scroll tick; 4x CPU throttle: median frame 16.7 ms, no long frames, no console errors. Reduced motion: no flying sheets, the stack stays.
- Arabic: same `dir="ltr"` island as before (sheets are objects, never mirrored).
- Tuning: the cast is `buildCast()`; timing is `BURST_FROM/BURST_TO` and `FADE_FROM/FADE_TO`.

## Two-row category tabs (`CategoryGallery.jsx`, all four languages)
Below 1024 px the four tabs are a 2 x 2 grid (two per row), at 1024 px and up one row. Every label must fit on ONE line in a half-width cell at 320 px (13 px semibold, about 116 px of text), so the wording was shortened with the owner's permission:

| | EN | ES | FR | AR |
|---|---|---|---|---|
| Elyon | Lifestyle & social | Estilo de vida | Lifestyle et social | لايف ستايل وسوشيال |
| | Street interviews | Entrevistas | Micros-trottoirs | مقابلات الشارع |
| | Comparisons (was On-camera comparisons) | Comparativas | Comparatifs | مقارنات أمام الكاميرا |
| | Discount offers | Descuentos | Promotions | عروض وخصومات |
| Graspo | Meet the team | El equipo | L’équipe | فريق غراسبو |
| | Millions of views | Millones de vistas | Millions de vues | ملايين المشاهدات |
| | Print expertise (was Print quality & expertise) | Calidad y técnica | Savoir-faire | جودة الطباعة وخبرتنا |
| | Sharjah Book Fair (was ...interviews) | Feria de Sharjah | Salon de Sharjah | معرض الشارقة للكتاب |

Checked in a browser at 320, 360, 390, 430, 768, 1024 and 1440 px in the four languages on both case studies: two rows of 44 px pills on phones and tablets, one row on desktop, no overflow. The Elyon heading's figure may wrap below 640 px (Arabic at 320 px overflowed). Tests: `tests/paper-burst-and-tabs.test.mjs`.
