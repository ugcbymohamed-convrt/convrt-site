# Graspo case-study gallery (30 Nov 2026)

"We've created 180 videos for Graspo and counting." replaces "What actually ran on the feed." and its three phone mockups on the Graspo case study in English, Spanish, French and Arabic.
Component `src/components/graspo/GraspoGallery.jsx`, data `src/content/graspoGallery.js`, copy in the existing dictionaries (`es/dict-casestudies.js`, `fr/dict-casestudies.js`, `ar/dict-graspo.js`), tests `tests/graspo-gallery.test.mjs`.

## Behaviour
- One heading, four tabs (the first tab of the language's order is selected on every fresh load: English, Spanish and French open on "Meet the team", then "Millions of views", "Print quality & expertise", "Sharjah Book Fair interviews"; Arabic keeps "Millions of views" first), one carousel. No descriptions, eyebrow or creator badges. Same card, scroller, arrows and progress bar vocabulary as the Creator Showcase.
- Only the selected category is rendered, so the posters of the other three categories are never requested on load. Posters are responsive WebP (`-w270/-w405/-w540`, `scripts/optimize-images.py`, cached for a year under `/showcase/graspo-gallery/`).
- Nothing about a video (no `<video>`, manifest or segment) exists until a visitor presses play. One player at a time: another card, another tab or leaving the page unmounts it and empties its source.
- View badges (first category only) are the owner's exact integers, written in full per language (Arabic keeps Western digits 0123456789 everywhere in this section, owner decision 30 Nov 2026).

## Media (source of truth: the owner's Graspo.zip; the raw ZIP and MP4s are not in this repository)
Videos are on Cloudflare Stream (account in `reference` memory; played from the customer hostname by `attachHls`). Two clips already existed on Stream (frame match verified, MSE 0.3): `million-1` = graspo-3, `million-3` = graspo-2. The other sixteen were uploaded on 30 Nov 2026.

| id | ZIP folder | Stream id | views |
|---|---|---|---|
| million-1 | Million+ videos / 7,554,467 views | `c1379ace38f2fa19ef2a45de1bb5d4b1` | 7554467 |
| million-2 | Million+ videos / 1,968,076 views | `eb83d57a116122332c6f537096a5d602` | 1968076 |
| million-3 | Million+ videos / 1,203,387 views | `3616606e3ca6d1a85c8a57d7cc2f656f` | 1203387 |
| million-4 | Million+ videos / 264,338 views | `f01e72af6f9f858081e9fbbb0bb48c95` | 264338 |
| quality-1 | Quality & expertise / 1 | `59bb32c64f11bd2390bf5630c0deeab6` |  |
| quality-2 | Quality & expertise / 2 | `126b9975b450540f6d1371e360e96559` |  |
| quality-3 | Quality & expertise / 3 | `093e5bb1871d8d21542d585cdbcc7e26` |  |
| quality-4 | Quality & expertise / 4 | `7d230b42c094e22b89bb14a8fe73cec1` |  |
| team-1 | The team / Paul (Head Of Sales) interview / 1 | `8e83acc62f6fc87c416aa9b040cffdad` |  |
| team-2 | The team / Paul (Head Of Sales) interview / 2 | `b840cec099c34fdbe4f9adb1e8c89a3b` |  |
| team-3 | The team / Paul (Head Of Sales) interview / 3 | `6b8d2b115ddf32eb4431e601bdf74755` |  |
| team-4 | The team / Paul (Head Of Sales) interview / 4 | `058a9e8009f438b52fb066323b81b39e` |  |
| team-5 | The team / Stepan (CEO) interview / 5 | `e9445b307226d79d626b2eb295811262` |  |
| team-6 | The team / Stepan (CEO) interview / 6 | `194ffba432188b73f1fa1ed8029e1e48` |  |
| sharjah-1 | Sharjah book fair interview / 1 | `d25bb9473811d606336ca112cf98102f` |  |
| sharjah-2 | Sharjah book fair interview / 2 | `e621f50bdc320bb4cf9d06b9e414b338` |  |
| sharjah-3 | Sharjah book fair interview / 3 | `bd12dc3a39a4a109f609552da5c358e5` |  |
| sharjah-4 | Sharjah book fair interview / 4 | `c65373f14d151cfabf72e13fa220cb89` |  |

To replace or add a video: upload to Stream, put its uid in `graspoGallery.js`, run `python3 scripts/graspo-gallery-posters.py <unzipped folder>` (extend its LEAVES map) and `python3 scripts/optimize-images.py`, then update the counts in the test.

## Arabic Organic Social page hero (30 Nov 2026)
The three hero phones of `/ar/social-media-video-production` are now `ar-organic-1` (centre, = million-2, exact count 1,968,076), `ar-organic-2` (right, = quality-3) and `ar-organic-3` (left, = team-4) in `src/content/portfolio.js` (`serviceOnly`: on that page only). The three older Arabic Graspo videos (`ar-graspo-1..3`) are `showcaseOnly` now: still in the Arabic Creator Showcase and the homepage Graspo panel, no longer on the Organic page. To swap the centre video, reorder the three entries in the file.

## Clip titles (30 Nov 2026)

Each video has one title in en/es/fr/ar in `src/content/mediaTitles.js` (keyed by Stream id): the play button is "Play video: <title>" and the player carries the same label. The titles are written from the clip's frames and on-screen Arabic and are not shown as text on the cards. The `/scale` previews and the Arabic Organic page / homepage panel use the same record. See `docs/image-alt-text.md` for the rules and the owner-review list.
