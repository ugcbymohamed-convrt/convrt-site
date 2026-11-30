# Elyon Dubai case-study gallery and the Showcase "Long-term clients" filter (30 Nov 2026)

"We've produced 160+ creatives for Elyon Dubai." replaces "What actually ran on paid social." and its three phone mockups in `#elyon-videos` on the Elyon case study in English, Spanish, French and Arabic (the hero's secondary CTA still scrolls there).
The Creator Showcase (`/creator-showcase`, `/es|/fr|/ar/…`) gets one more filter, **Long-term clients**, that shows the Elyon Dubai and Graspo case-study videos as two rows with a "View case study" link each.

## Code
- `src/components/gallery/CategoryGallery.jsx` (heading + tabs + carousel) and `GalleryCarousel.jsx` (carousel, card, player, view badge): **shared** by `graspo/GraspoGallery.jsx`, `elyon/ElyonGallery.jsx` and `ourwork/LongTermClients.jsx`. A fix to the card, player or carousel lands in all three. (Before this change the Graspo gallery held its own copy of this code; its behaviour, ids and events are unchanged.)
- Data: `src/content/elyonGallery.js` (16 videos), `src/content/graspoGallery.js` (18). Posters: `scripts/elyon-gallery-posters.py` then `scripts/optimize-images.py` (`public/showcase/elyon-gallery/`, 540 x 960 WebP + `-w270/-w405/-w540`, cached for a year).
- Copy: heading and tab names in `es/dict-casestudies.js`, `fr/dict-casestudies.js`, `ar/dict-elyon.js`; the filter name in the three `dict-showcase.js`. Tests: `tests/elyon-gallery.test.mjs` (plus the updated `graspo-gallery`, `arabic-elyon`, `arabic`, `creator-showcase`, `final-copy-refinements`, `mobile-founder`, `video-posters` tests).

## The figure
The heading uses the documented partnership total: `ELYON_METRICS[0]` in `src/caseStudies/data.js` = **"160+" / "Creatives Produced"** ("Full library, and counting"), footnoted on the metric card as every batch, format and follow-up variation produced since launch (client-shared Meta Ads Manager results and the internal production tracker) and listed in `PUBLIC_CLAIMS` (`elyon-creatives`). No newer wording exists in the repository, so 160+ is used in all four languages. The 15 gallery videos are *selected examples* of that total; the heading never says "videos", "tested" or "and counting". Arabic reads «أكثر من 160 مادة إعلانية» with Western digits and the established client spelling «إيليون دبي». (The brief supplied Arabic-Indic «١٦٠»; commit 7026baa then changed the sibling Graspo heading to Western digits at the owner's word, "not Arabic numerals", and `tests/arabic.test.mjs` forbids Arabic-Indic digits site-wide, so Western digits are used. One dictionary line to change back.)

## Behaviour
- Colours: the case-study gallery wears the Elyon case study's champagne gold (`ACCENT` #c9a668 in `components/elyon/theme.js`: heading figure, selected tab, card hairline and glow, play control, progress bar, arrows). `CategoryGallery` takes an `accent` prop that sets the `--ga` variable the shared classes read; without it (Graspo, the Showcase rows) the gallery stays the sitewide lime.
- Tabs (owner, 30 Nov 2026): Lifestyle & social (default on every fresh load) → Street interviews → On-camera comparisons → Discount offers. Graspo's own tab order is `graspoCategoryOrder` (commit 7026baa, owner 30 Nov 2026): English, Spanish and French open on "Meet the team", Arabic on "Millions of views"; see the open points.
- Only the selected category is rendered, so the other categories' posters are never requested; a tab swap keeps the page's scroll position, returns the carousel to its first card and releases any player. No `<video>`, manifest or segment exists before a visitor presses play; one player per page (on the Showcase, across both rows).
- No per-ad result, view count, title or creator badge on any Elyon card (no approved evidence identifies a result with a clip); the Graspo cards keep their exact owner-supplied view counts.
- Showcase: the filter is the last pill, no count, never the default. Its rows are mounted (and their code, a lazy chunk of 1.4 kB gzip, fetched) only while it is selected, so the ordinary Showcase requests no client poster or video. The footage keeps its own spoken language in every locale; the spoken-language filter row is hidden in this view.
- The row carousels use `scroll-px-5` so the first card of a row snaps with its margin on phones instead of touching the screen edge (this also applies to the Graspo gallery).

## Media (source of truth: the owner's ELYON.zip; the ZIP and the MP4s are not in this repository)
Videos are on Cloudflare Stream. The ZIP holds 16 files in four folders; one (Street Interviews) is a byte-identical copy of Video #8 (same MD5), so the gallery first had 15 videos. The owner then asked for the 4th street interview to be the video on the right of the homepage "Founder experience" stage (`showcase-elyon-2` in `portfolio.js`, Stream `0905b814e2ba3950197b5bfe1cefae38`, 44 s, reused: not uploaded twice), so the gallery has 16 videos: 4 / 4 / 4 / 4. `discount-4` was already on Stream (byte size identical). The other fourteen were uploaded on 30 Nov 2026; the 4K files (and the 232 MB one, above the 200 MB direct-upload limit) were first scaled to 1080 x 1920 (H.264 CRF 18). All 16 report `readyToStream`, and every poster frame matches its own video's frame at the same second (MSE 2-6, nearest match always itself).

| id | ZIP folder / file | Stream id | poster frame |
|---|---|---|---|
| lifestyle-1 | Social & Lifestyle Angle / Video #25 - Gas Station (Situational - Infinity).mp4 | `a415944fd1870ac3a8147cd6ceec3b0f` | 5.6 s |
| lifestyle-2 | Social & Lifestyle Angle / Video #28 - My night out Perfume.mp4 | `106223e24c5209745427cbac18dd9133` | 6.5 s |
| lifestyle-3 | Social & Lifestyle Angle / Video #30 - Friend's Coffee Compliment Seeker.mp4 | `ee90f7411dadc750a0b63e6ff78d6f1e` | 10.0 s |
| lifestyle-4 | Social & Lifestyle Angle / (unnumbered file, car interview) | `7c41f4f3fe46261fe661a98c36c6ec05` | 8.0 s |
| street-1 | Street Interviews / Video #8 - Interview - Aria in one Word 1.mp4 | `0aa5a90c53d3afe89e531f2988a162d0` | 3.6 s |
| street-2 | Street Interviews / Video #13 - Interview - Aria with Perfume expert.mp4 | `c72427d4e81d7db890f16ae6d83d2165` | 1.4 s |
| street-3 | Street Interviews / Video #15 - Interview - Aging Paid off.mp4 | `250a5720d7e8d996dd59da35e8337ead` | 8.3 s |
| street-4 | homepage Founder experience stage, right video (`showcase-elyon-2`), already on Stream | `0905b814e2ba3950197b5bfe1cefae38` | 3.5 s |
| comparison-1 | Comparison Angle / Video #19 - Elyon vs Other perfumes.mp4 | `7638897d79ac1a2795680a85a2f69281` | 15.0 s |
| comparison-2 | Comparison Angle / Video #20 - Save on Perfumes (Comparison Angle - Infinity).mp4 | `6d8a6d9a9d0e13591a5543caf4e60760` | 25.5 s |
| comparison-3 | Comparison Angle / Video #21 - Exposing perfume brands (Comparison Angle - Infinity).mp4 | `a749508bc2d3b6f216c183e5cf382321` | 22.8 s |
| comparison-4 | Comparison Angle / Video #22 - Oil Concentration Focused (Comparison Angle - Infinity).mp4 | `a26b6ab5952b2b86be592e67098dd40d` | 21.3 s |
| discount-1 | Discount Angle / Video #16 - Full Set Discount.mp4 | `1beeef747981382ca5c2d67a1edf0450` | 8.8 s |
| discount-2 | Discount Angle / Video #17 - Full Set Discount #2.mp4 | `0d80349dcc1cc6ad7f1628c84869c6ac` | 32.0 s |
| discount-3 | Discount Angle / Video #18- Bundle discount (Discount Angle - All).mp4 | `11eae57c655feed61aa0e475415c7772` | 22.0 s |
| discount-4 | Discount Angle / Video #8_ Faceless UGC - Eid Offer.mp4 | `fa02007b36fae2b3bb68c97cdd00e9fc` | 1.4 s |

To add or replace a video: upload to Stream, put its uid in `elyonGallery.js`, add its second to the poster script, run both scripts, update the counts in the test.

## Open points for the owner
- **Graspo default tab.** The brief says Graspo must open on "Million+ videos" in all four languages; the Graspo branch tip (7026baa, pushed 15:02 after this work started) deliberately makes "Meet the team" first on en/es/fr. This branch keeps that commit's order. To open on Million+ everywhere, make `graspoCategoryOrder` in `src/content/graspoGallery.js` return `['million','quality','team','sharjah']` and update its test.
- RESOLVED (owner, 30 Nov 2026): the 4th street interview is the homepage right-hand video (see above), and the homepage Elyon panel's LEFT video (`showcase-elyon-3` in `portfolio.js`) is now the car interview "No seriously" (`7c41f4f3…`, the same Stream video as `lifestyle-4`, poster frame 8.0 s in `posterFrames.js`); the previous left video `9e6cb843…` is no longer used by the homepage. The English homepage only: the Spanish, French and Arabic homepage panels keep their own videos. It was: the Street Interviews folder asks (in the file name of the duplicate) for "the interview already shared in the founder's experience (right one)" as its fourth video, and one Lifestyle file's name mentions replacing the left video of the homepage "Founder experience" section. Neither was acted on: a file name is not an instruction, so Street interviews shows three videos and the homepage is untouched. Confirm which Stream video the fourth one is (and whether the homepage should change) and it is a one-line addition.
- Frames (revised twice on 30 Nov 2026 at the owner's request; second pass: for every video that shows the presenter, a frame of him smiling to camera, ideally holding up the perfume, from a ~0.7 s contact sheet): the comparison and discount posters were re-picked from a denser contact sheet (every ~2 s) for a more inviting frame, the presenter smiling to camera or holding up the perfume (the faceless Eid offer keeps its title frame). Each poster was chosen from an eight-frame contact sheet; captions burned into the footage sit under some play buttons (the footage's own text).
