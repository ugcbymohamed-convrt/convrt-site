# Graspo hero paper burst and two-row gallery tabs (30 Nov 2026)

## Paper burst (`src/components/graspo/GraspoHeroScene.jsx`, `GraspoHero.jsx`)
Owner brief: the small paper movement under the hero buttons was "not premium"; it must be a spectacular scroll-down animation in which the papers shatter and fly all over the black frame.
- `GraspoPile` (in the text column, under the buttons) is the stack and reserves the space (prerendered, no layout shift). `GraspoHeroScene` (a direct child of the hero `<section>`, before the text) draws two full-hero layers fed by the stack: **far** sheets (z-0, behind the copy: 14 small dim sheets ending at 10-22 % opacity, so the grey paragraph keeps its contrast) and **near** sheets (z-20, in front: 7 bright sheets and 3 sheets that **shatter** into 6 shards each; they cross the screen in flight and land half cropped against the left and right edges).
- Scroll model: the shared `useScrollDriver` "viewport" model on the stack (`viewportRange [0.95, 0.1]`); the burst runs from 10 % to 88 % of that trip (about 60 % of a screen height of scrolling) with a per-sheet delay; a lime flash and one shock-wave ring come out of the stack; landed sheets keep a slow sway tied to the scroll. Phones (hero narrower than 700 px) get smaller near sheets, shards that scatter outward, and edge landings further out so the copy and buttons stay clear.
- Cheap by construction: transforms and opacity only, no filter/blur/canvas/image, 39 elements, written imperatively from one rAF per scroll tick, driver idle off-screen. Geometry is measured on every tick (hero size, stack position), so it is right in every language and after layout shifts. Reduced motion: no animation, the finished composition is drawn once.
- Arabic: the scene runs in the same `dir="ltr"` island as before (sheets are objects, never mirrored). The old desktop right-hand pile and the phone-only stack were replaced: the stack now shows at every width.
- Tuning: the cast (counts, sizes, opacities, landing zones) is `buildCast()`; timing is `BURST_FROM/BURST_TO` and the driver range. Verified on a local build: 4x CPU throttle, median frame 16.7 ms in English, Arabic and desktop, no console errors.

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
