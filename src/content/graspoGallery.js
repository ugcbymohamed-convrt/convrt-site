/* THE GRASPO CASE-STUDY GALLERY: the 18 videos behind "We've created 180 videos for Graspo and counting." (src/components/graspo/GraspoGallery.jsx, the Graspo case study in all four languages).

   ONE inventory for every language: the videos are Arabic-language Graspo content, the posters are their original frames, and only the interface (heading, tab names, accessible names, view badges) is translated.
   The source of truth is the owner's media folder (Graspo.zip, 30 Nov 2026), whose folder structure gives the categories and the order; each leaf folder pairs one MP4 with its JPG poster. The raw ZIP and the
   source MP4s are NOT in this repository. Posters: scripts/graspo-gallery-posters.py -> public/showcase/graspo-gallery/<id>.webp (+ responsive variants from scripts/optimize-images.py). Videos: Cloudflare Stream
   (src/lib/streamHost.js plays them from the account's own customer hostname). docs/graspo-gallery.md has the folder -> id -> Stream id table and how to add or replace a video.

   RULES. The `views` field exists only where the owner supplied the exact count (the first category, "Million+ videos": 7,554,467 / 1,968,076 / 1,203,387 / 264,338): it is shown as given, never rounded, summed, dated or
   attributed to a platform. No caption, guest name or performance claim is invented for any video; each clip's TITLE (its play button's accessible name, not visible text) is in src/content/mediaTitles.js, written from its frames and on-screen text. `alt` is the poster's description for image search and assistive technology: it says only what is visible in the frame (no names, no result, no translation of the on-screen Arabic), in English here and in es/fr/ar through the dictionaries (dict-casestudies.js, dict-graspo.js). Order inside a category is the folder order; the first category is sorted by views, descending.
   Two clips (million-1, million-3) are the Stream assets the Graspo case study already used (graspo-3 and graspo-2, matching frames verified); the other sixteen were uploaded on 30 Nov 2026. */

export const GRASPO_GALLERY_CATEGORIES = ['million', 'quality', 'team', 'sharjah']

export const GRASPO_GALLERY = [
  { id: 'million-1', category: 'million', stream: 'c1379ace38f2fa19ef2a45de1bb5d4b1', poster: '/showcase/graspo-gallery/million-1.webp', alt: "A hand holding a printed card with a dragon illustration, under Arabic headline text and the Graspo logo.", views: 7554467 },
  { id: 'million-2', category: 'million', stream: 'eb83d57a116122332c6f537096a5d602', poster: '/showcase/graspo-gallery/million-2.webp', alt: "A presenter in a navy coat points at a large number 1 in front of a big printing press, under Arabic headline text.", views: 1968076 },
  { id: 'million-3', category: 'million', stream: '3616606e3ca6d1a85c8a57d7cc2f656f', poster: '/showcase/graspo-gallery/million-3.webp', alt: "A hand holding up a small black machine part, under Arabic headline text and the Graspo logo.", views: 1203387 },
  { id: 'million-4', category: 'million', stream: 'f01e72af6f9f858081e9fbbb0bb48c95', poster: '/showcase/graspo-gallery/million-4.webp', alt: "A printed sheet with a colorful food photograph held up in the print shop, under Arabic headline text.", views: 264338 },
  { id: 'quality-1', category: 'quality', stream: '59bb32c64f11bd2390bf5630c0deeab6', poster: '/showcase/graspo-gallery/quality-1.webp', alt: "A close-up of a spiral-bound book lying open, under Arabic headline text and the Graspo logo." },
  { id: 'quality-2', category: 'quality', stream: '126b9975b450540f6d1371e360e96559', poster: '/showcase/graspo-gallery/quality-2.webp', alt: "A close-up of the blue roller of a printing press, with Arabic text and the Graspo logo." },
  { id: 'quality-3', category: 'quality', stream: '093e5bb1871d8d21542d585cdbcc7e26', poster: '/showcase/graspo-gallery/quality-3.webp', alt: "A worker in a navy T-shirt, seen from behind, at a workstation in a warehouse, under Arabic headline text." },
  { id: 'quality-4', category: 'quality', stream: '7d230b42c094e22b89bb14a8fe73cec1', poster: '/showcase/graspo-gallery/quality-4.webp', alt: "A presenter covering his face with one hand in front of a printing press, under large Arabic headline text." },
  { id: 'team-1', category: 'team', stream: '8e83acc62f6fc87c416aa9b040cffdad', poster: '/showcase/graspo-gallery/team-1.webp', alt: "Two men walking side by side through an industrial building, under Arabic headline text and the Graspo logo." },
  { id: 'team-2', category: 'team', stream: 'b840cec099c34fdbe4f9adb1e8c89a3b', poster: '/showcase/graspo-gallery/team-2.webp', alt: "Two men standing side by side outdoors, one in a white shirt, under large Arabic headline text." },
  { id: 'team-3', category: 'team', stream: '6b8d2b115ddf32eb4431e601bdf74755', poster: '/showcase/graspo-gallery/team-3.webp', alt: "Two men talking in front of a collage of national flags, under Arabic headline text." },
  { id: 'team-4', category: 'team', stream: '058a9e8009f438b52fb066323b81b39e', poster: '/showcase/graspo-gallery/team-4.webp', alt: "Two men standing in front of a Sharjah International Book Fair banner." },
  { id: 'team-5', category: 'team', stream: 'e9445b307226d79d626b2eb295811262', poster: '/showcase/graspo-gallery/team-5.webp', alt: "A man in a black shirt smiling at a wooden table, with Arabic text and the number 6." },
  { id: 'team-6', category: 'team', stream: '194ffba432188b73f1fa1ed8029e1e48', poster: '/showcase/graspo-gallery/team-6.webp', alt: "A man in a black shirt at a wooden table, with a “CEO” label and an arrow pointing at him." },
  { id: 'sharjah-1', category: 'sharjah', stream: 'd25bb9473811d606336ca112cf98102f', poster: '/showcase/graspo-gallery/sharjah-1.webp', alt: "A man in a white kandura and headscarf stands in front of book displays at a book fair, under Arabic title text and the Graspo logo." },
  { id: 'sharjah-2', category: 'sharjah', stream: 'e621f50bdc320bb4cf9d06b9e414b338', poster: '/showcase/graspo-gallery/sharjah-2.webp', alt: "A woman in a black headscarf and glasses stands in front of book displays at a book fair, under Arabic title text and the Graspo logo." },
  { id: 'sharjah-3', category: 'sharjah', stream: 'bd12dc3a39a4a109f609552da5c358e5', poster: '/showcase/graspo-gallery/sharjah-3.webp', alt: "A man in a white kandura and headscarf speaks to the camera at a book fair, under Arabic title text and the Graspo logo." },
  { id: 'sharjah-4', category: 'sharjah', stream: 'c65373f14d151cfabf72e13fa220cb89', poster: '/showcase/graspo-gallery/sharjah-4.webp', alt: "A woman with long reddish-brown hair smiles as she looks down at a book, under Arabic title text and the Graspo logo." },
]

/* THE ORDER OF THE TABS, per language (owner, 30 Nov 2026): English, Spanish and French open on "Meet the team" and put "Millions of views" second; the Arabic page keeps its original order, "Millions of views" first.
   The first entry is the tab selected on every fresh load. */
export const graspoCategoryOrder = (locale) => (locale === 'ar' ? ['million', 'quality', 'team', 'sharjah'] : ['team', 'million', 'quality', 'sharjah'])

export const galleryCategory = (id) => GRASPO_GALLERY.filter((v) => v.category === id)
