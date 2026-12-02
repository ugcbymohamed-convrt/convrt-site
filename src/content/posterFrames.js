/* POSTER FRAMES: the still frame shown before playback for every video on the site, one entry per Cloudflare Stream video (the id is the Stream uid), in SECONDS.

   WHY. A poster is the first thing a visitor sees of a video; the default frame (the first one) is often a half-transition, a mid-word caption or a blank. Each frame below was chosen by looking at ten
   candidates taken across the video: a clear, natural face with open eyes where there is one, a recognisable product, good light and composition, no half-cut and as little stray caption as the
   footage allows. They are real frames of the real footage (Cloudflare Stream thumbnails), never generated images.

   HOW IT IS USED. Same-origin posters (public/portfolio/*.webp, the hero stages, galleries and the Showcase) are re-exported from these frames by scripts/poster-frames.py; videos that point at Stream
   thumbnails (the homepage client panels, the two case studies, the /scale video) read the time through streamPoster() below. Every place that shows the same video therefore shows the same frame.
   To change a frame: edit the number here, run `python3 scripts/poster-frames.py`, and commit the regenerated images. Nothing is uploaded or re-encoded on Cloudflare, and no account setting changes.
   A video that is not listed keeps its current poster (the Roadmap explainer keeps its deliberately chosen 25.6 s frame). Inventory and contact sheet: docs/video-thumbnails.md. */

import { streamThumbnail } from '../lib/streamHost.js'

export const POSTER_FRAMES = {
  'a6b552a1707dd90418da14caeb1a9b70': 9.0, // portfolio:es-ugc-hero-4 [es] (ES.mp4, 2026-12-02): creator looking at the camera, open eyes, hands mid-gesture, small caption
  'a32cb282a9ef41333b79f86da02a46ad': 22.2, // portfolio:ar-mohamed-zory [ar]
  '9e7fca5cfa5146f40a26d0e2d066ed14': 13.6, // portfolio:ar-mohamed-clothing [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '1bb5e1f61c5c4efb56c378f568ca0f5b': 25.2, // portfolio:ar-mohamed-bag [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  'a256f8f429c8e2d26256e894af970dbf': 18.8, // portfolio:ar-oneroyal-1 [ar]
  '871ea801a38e653cd48c036374966382': 5.1, // portfolio:ar-oneroyal-2 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '8bc61e80a5240cde3f16a90f63dbc4fa': 11.6, // portfolio:ar-oneroyal-3 [ar]
  '3431182e01b2bfd16e7734c2f9e3e99f': 0.4, // home-hero-ar:home-hero-ar-main [ar] (ARABIC.mp4, 2026-11-26): presenter smiling at the camera, open eyes, coffee cup and the comment bubble, no caption word mid-frame
  '442dfb5fe6a49dffd032ecd920414512': 13.0, // portfolio:ar-ugc-hero-1 [ar]
  'e76683d744c46ecfe8e1fb53b273b926': 15.6, // portfolio:ar-ugc-hero-2 [ar]
  '6d550ed3188d606de1b28dfd389c3abd': 33.2, // portfolio:ar-ugc-1 [ar]
  'ad0e4e3babf8a7dc94a67df48d48399a': 25.8, // portfolio:ar-ugc-2 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '49313eccb88e9b95a4985d59777d8e41': 30.9, // portfolio:ar-ugc-3 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  'a073ed5202bdd7c83de8312cefa3e419': 1.7, // portfolio:ar-ugc-4 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '10c436de7f9b0c5bfbdee723aff56659': 15.4, // portfolio:ar-ugc-5 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  'fa580c253a9bb4d64b04c1226de96819': 29.0, // portfolio:ar-ugc-6 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '0241249ccf242630f097d03ac8cc11b9': 14.5, // portfolio:ar-ugc-7 [ar]
  '002d9dab913f13496e6513e4a7761ec9': 35.9, // portfolio:ar-ugc-8 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '583c9f5132d0cfe0f2eb26ea1df73446': 7.0, // portfolio:ar-ugc-9 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '573acd81f098fb29bf4145d3dd1463a4': 19.2, // portfolio:ar-mohamed-clothing-2 [ar]; owner-chosen frame 2026-11-25 (looking down, the clothing brand's logo on screen)
  'ed635c7d6db2d44efda5fc73454acfa3': 9.0, // portfolio:ar-mohamed-bottle [ar]: face centred, eyes open, no caption in the way
  '0cf5d2139e0769332c053ac71984ca14': 0.5, // portfolio:ar-ugc-10 [ar] // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '7359123313ee51b95976e3ae6adc331e': 10.4, // portfolio:en-milad-saas-1; owner-chosen frame 2026-11-25 (SOLUTION)
  '60c9247e04b35d3dde12aa6c918aa1d6': 1.8, // portfolio:en-milad-spokesperson-1 // owner-chosen frame 2026-11-25 (Videos Placement folder screenshot)
  '37d2799756ba9cc827b3381b034474ce': 2.5, // portfolio:es-showcase-elyon-1 (Spanish homepage stage, group Elyon Dubai): the "Spanish girls trying Elyon Dubai" title frame
  '8cc42ca3f0a33667eb14cf5e2449b4ad': 9.5, // portfolio:es-showcase-elyon-2
  'dc0a340190fc4cd310e24448dda4f170': 11.9, // portfolio:es-showcase-elyon-3
  '3bf715996728cd9e862d848878665f92': 15.9, // portfolio:es-showcase-mixed-1 (group E-commerce / UGC)
  '220122131040d62f1ce2d96ea9f98615': 12.6, // portfolio:es-showcase-mixed-2 (owner-picked frame: single white watch, 2026-11-24)
  'b4daf32122e679f3af1c6ccc07eec8a7': 7.6, // portfolio:es-showcase-mixed-3 (owner-picked frame: bending stretch, 2026-11-24)
  'c1dd083d5550608a139f656670bd77a5': 27.3, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-ugc-hero-1 [fr]
  '0346ed0881533220ba77bc4b3d4c26f9': 8.3, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-ugc-hero-2 [fr]
  '5b1058e9c68ab7b05bd24858ceaadb9c': 20.9, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-ugc-hero-3 [fr]
  '7c681c012def2539e7c32c99889d8662': 18.6, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-ugc-1 [fr]
  'a273a9e766e0baf7eed8a6ad72c8892b': 6.3, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-ugc-2 [fr]
  'dc221b5a412f48ab937b60f5fbc7ade1': 0.4, // home-hero-fr:home-hero-fr-main (FRENCH.mp4, 2026-11-26; clear face, open eyes, coffee cup, the comment bubble, no caption word mid-frame)
  '8797ae3fba20c95e9d9d10eefda840c9': 3.4, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-mohamed-comma [fr]
  'a4a52503d855717880ed6dcbaca724b5': 1.9, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-mohamed-route-facile [fr]
  '5639f5ff6b02b7501b946aef4466ad4c': 1.4, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-mohamed-skycop [fr]
  'e4e8c66b5d6fef3d15ddf31ebcd17550': 22.1, // owner-placed thumbnail 2026-11-25 (matched to the owner's reference screenshots): portfolio:fr-mohamed-tripmap [fr]
  '9eedb31ea2296e96882de394b0a7e3a7': 3.0, // portfolio:fr-showcase-fixd-1 (French client stage, landscape)
  '490a0502253d32c4b22085077b396437': 3.0, // portfolio:fr-showcase-fixd-2 (French client stage, landscape)
  '39e4049b9e5993f5143037b2ebbc9bb5': 20.0, // portfolio:fr-showcase-fixd-3 (French client stage, landscape; the FIXD device in hand)
  '6c04c13dbb9ff7042f30e028b7394fe6': 4.5, // portfolio:es-ugc-hero-1 [es]
  '816d316906f79fe216d6f62079a0047f': 6.1, // reviewed 2026-11-24 (contact sheet, was 23.8 s):/ portfolio:es-ugc-hero-2 [es]
  '75e7a204d0d4d2c75fe1ad19f0348461': 17.5, // reviewed 2026-11-24 (contact sheet, was 3.9 s):/ portfolio:es-ugc-hero-3 [es]
  '04b0b9817dea7ad5f29e67d98499e8a4': 24.5, // portfolio:es-ugc-1 [es]; home-hero-es:home-hero-es-right
  '3e6b7af68da8f3258c2d6f4893b142bd': 30.8, // reviewed 2026-11-24 (contact sheet, was 15.8 s):/ portfolio:es-ugc-2 [es]; home-hero-es:home-hero-es-left
  'c118345b54c4a9a6fc3a319b2a66e5db': 3.2, // portfolio:es-ugc-3 [es]
  'f4739a0bd536b672933a522bb5a6b779': 33.2, // reviewed 2026-11-24 (contact sheet, was 28.9 s):/ portfolio:es-ugc-4 [es]
  '3866056a8606c49abad3aa2e7dfee6f6': 18.2, // reviewed 2026-11-24 (contact sheet, was 7.1 s):/ portfolio:es-ugc-5 [es]
  '8766cb0a94b775b2c9bc50005d03fb9c': 10.1, // portfolio:es-ugc-6 [es]
  '6426e524291b27be4e42a93f51155029': 10.1, // portfolio:es-spokesperson-hero-1 [es]
  '654557e3f08432a3b05cf115d05b0c0d': 4.8, // portfolio:es-spokesperson-hero-2 [es]
  '1941b043cd48c685b59f4c3299003daa': 5.3, // reviewed 2026-11-24 (contact sheet, was 8.2 s):/ portfolio:es-spokesperson-hero-3 [es]
  'fff13512cc21b7386a7b0a998e06047c': 7.6, // portfolio:es-spokesperson-1 [es]
  'b5c4b83376e5a02b0f0d87de7bd17f30': 11.7, // portfolio:es-spokesperson-2 [es]
  'f7a739320888ea494053b02f6eb84989': 41.8, // reviewed 2026-11-24 (contact sheet, was 14.5 s):/ portfolio:es-spokesperson-3 [es]
  'c3adc98013a1a85a8b5bf6f6c410818f': 4.1, // portfolio:es-spokesperson-4 [es]
  '9e721f7dfa716703db3c3aa731d34e48': 10.2, // portfolio:es-spokesperson-5 [es]
  '4af34968812800c11e7c6f4121f65d9e': 27.3, // portfolio:es-spokesperson-6 [es]
  '80fc999238285c7f73757c78d9bcd8e7': 28.3, // portfolio:saas-creator-1
  '0b429c9cebb978105af85bdfb766d992': 5.6, // portfolio:saas-creator-2
  'e767742bb12024437e9df368cedbfba2': 35.3, // portfolio:spokesperson-gal-1
  'adbf89cb6c07bb06e708c2a03e4cf2f6': 11.4, // portfolio:spokesperson-gal-2
  'cc23b5a0e85bdbadf89a7e097891a622': 11.7, // portfolio:organic-hero-1
  '1861992017574fb69bdf5c4db91e56d2': 1.6, // portfolio:creator-17
  '250a9cb5f26c74728d775086879251d1': 3.6, // portfolio:spokesperson-gal-3
  '3a41e0f797a707576ff9af9fb9fb6a81': 9.1, // portfolio:ugc-gal-5
  'b3db228064bde5cd076d22d9c938c2b0': 3.1, // portfolio:spokesperson-hero-1
  '7c4675614e9381fe40ae686f5cfb3a00': 1.9, // portfolio:organic-hero-2
  '749e2ad503f5db79d69086a47c59edd0': 39.4, // portfolio:ugc-gal-7
  'a71733d42f59d1cec7034c1daa0258ea': 15.8, // portfolio:spokesperson-gal-4
  'cd6654c2daf9e65bb1a1db2588a86f44': 16.7, // portfolio:creator-04
  'fc89d8e3119f2480e3bfaf1e19e20326': 11.0, // portfolio:creator-11
  'd9613dac26e702b0f7edc1acca8e73ea': 5.9, // portfolio:organic-hero-3
  'f1e725634fe6bd8b059048a33612658d': 6.1, // portfolio:creator-08
  '0d98f3a55ebd26c9b400e348d02972d9': 6.8, // portfolio:creator-15
  '93584825751798b27840b85a2ad43a6a': 3.9, // portfolio:creator-10
  '2bb321f0b45175d4b4a0b6e3f79206c9': 2.25, // portfolio:organic-gal-1; owner-chosen frame 2026-11-24 (pointing at camera, banknotes falling)
  'd9bbca50d128dd5fe0c605b8e59d873b': 1.0, // portfolio:ugc-hero-front (UGC page centre phone, 2026-11-27)
  '33a4063ee0e8dafe3379f0a97817036e': 5.6, // portfolio:ugc-hero-1; home-hero:home-hero-ugc-1
  '3058e60f87200babb0b6c60606923e1b': 4.8, // portfolio:creator-05
  'c8914f7a0db3ac9f5ffd0721115dbe20': 14.9, // portfolio:ugc-gal-1
  'c7c85203ea049a339796bffbef6f1b06': 0.8, // portfolio:organic-gal-2
  'c0c30e58489efad67789cdba1b58df23': 39.9, // portfolio:spokesperson-hero-2
  '8d8051df7b4e99d1fed68fc3dea44f4d': 24.8, // portfolio:creator-06
  '424622b3fffd8a0a2a20ad6bf274a0db': 0.4, // portfolio:creator-09; owner-chosen frame 2026-11-24 (sitting on the case, looking at camera)
  '0d3a810ee068bd311f13ffd4d7a7f3d6': 14.8, // portfolio:spokesperson-hero-3
  '6e56f6abcb371853fe557c52a7eb494a': 0.6, // portfolio:creator-16
  'e67c49d0d1cff6e3f160b4dbe6b1cea1': 2.1, // portfolio:organic-gal-3
  '79b1cd5d22e9f13587ab547e438e29ef': 1.8, // portfolio:ugc-gal-4; owner-chosen frame 2026-11-24 ("looking good" on the beach with the bag)
  '1188b4341860779830fa7365b1442959': 12.9, // portfolio:ugc-gal-3
  '63446474698139b4ac17c1f053212242': 18.7, // portfolio:ugc-hero-2; home-hero:home-hero-ugc-2
  'c8ed4698b9b20ccb49b84c2a5977d008': 1.4, // portfolio:organic-gal-4
  '9bbc90204d84630436a29bdd9ef3be17': 1.0, // portfolio:creator-02
  'b73842a409de5f4f6ae9d72733ea1152': 14.0, // portfolio:ugc-gal-8
  '8b15247d9a422614898b8bbb54591025': 0.4, // portfolio:ugc-gal-6; owner-chosen frame 2026-11-24 ("Here's how", razor in hand)
  'ff256a4643515d29b61c1f210c06476d': 9.9, // portfolio:ugc-gal-2
  '1fc1374cdfe428d10bfc40ad4eff9693': 1.7, // portfolio:ugc-hero-3
  '5fc046452d354eba0cff717239c4bee8': 1.5, // portfolio:creator-12
  '8d4dbbeabac272bddb23068c91037af8': 69.4, // portfolio:showcase-adscale-1 (home panel adscale)
  '08abef50c734085f25f345cdde4b1e33': 37.5, // portfolio:showcase-adscale-2 (home panel adscale)
  'fa02007b36fae2b3bb68c97cdd00e9fc': 26.4, // portfolio:showcase-elyon-1 (home panel elyon); elyon: Creator-Led Ad
  '0905b814e2ba3950197b5bfe1cefae38': 10.6, // portfolio:showcase-elyon-2 (home panel elyon); elyon: Street Interview
  '7c41f4f3fe46261fe661a98c36c6ec05': 8.0, // portfolio:showcase-elyon-3 (home panel elyon, left video, owner 2026-11-30: the car interview 'No seriously'); also the Elyon gallery's lifestyle-4
  '15dd5505109f6821ccdcb13fc3cdc1fd': 9.0, // portfolio:showcase-graspo-1 (home panel graspo); graspo 295K
  '3616606e3ca6d1a85c8a57d7cc2f656f': 3.6, // portfolio:showcase-graspo-2 (home panel graspo); graspo 1.2M
  'c1379ace38f2fa19ef2a45de1bb5d4b1': 4.6, // portfolio:showcase-graspo-3 (home panel graspo); graspo 7.5M
  '20c642c760e1937953fc33e98f3d859f': 1.6, // home-hero:home-hero-main
  '005317a3b3da8192c22b29cc2647046d': 0.4, // home-hero-es:home-hero-es-main (SPANISH.mp4, 2026-11-26; clear face, open eyes, coffee cup, the comment bubble)
  'a290d76bc0de09f3e404d16f3f40dda1': 3.3, // portfolio:en-josh-ugc-1 (smiling, holding the checklist, clean caption)
  '0d8c53adaf3db38b291077b3da441513': 6.4, // portfolio:en-josh-ugc-2 (face to camera, three fingers up, no caption in the way)
  'd0c08b8a1aaed35bfda22a201a2aebe4': 7.2, // portfolio:en-josh-saas-1 (the app scanning a plate: the product in use)
  '889f8b610a6d7cebde39bfa5844e92b1': 1.2, // portfolio:en-mohamed-spokesperson-1 (the hook line complete, clear face, landmark behind)
  '5f7b145ce6aff7388691c301d628699f': 5.7, // portfolio:en-mohamed-spokesperson-2 (the headline figure with a clear face)
  'd2edf70e059c4db4d4ab1368048bd6f4': 2.8, // portfolio:en-mohamed-ugc-1 (clear face, open eyes, the story starts)
  '2a37b139606ef2d9640281ed09c9d99f': 7.8, // portfolio:en-mohamed-ugc-2 (confident look to camera, lime caption); owner-chosen frame 2026-11-24 (holding the device out to camera)
  'a5e60be52e693016bb47bed4c801eb5f': 9.2, // scale VSL (poster, no time)
  'eb83d57a116122332c6f537096a5d602': 2.5, // portfolio:ar-organic-1 [ar] (Graspo gallery million-2): the nearest frame to the owner-supplied cover image, which IS the poster file (public/portfolio/ar-organic-1.webp); this time only serves Stream thumbnails
  '093e5bb1871d8d21542d585cdbcc7e26': 3.0, // portfolio:ar-organic-2 [ar] (Graspo gallery quality-3): same note, cover image = the poster file
  '058a9e8009f438b52fb066323b81b39e': 3.5, // portfolio:ar-organic-3 [ar] (Graspo gallery team-4): same note, cover image = the poster file
}

/* A poster file that must show a DIFFERENT frame from the shared one for its video (same-origin poster path -> seconds). The three Arabic Graspo posters use it: those Stream videos also appear on the English homepage panels and case
   study, whose frames (above) must not change. scripts/poster-frames.py reads it. */
export const POSTER_FRAME_OVERRIDES = {
  '/portfolio/ar-graspo-1.webp': 0.9, // owner-chosen frame 2026-11-25 (Videos Placement folder, Organic hero)
  '/portfolio/ar-graspo-2.webp': 3.2,
  '/portfolio/ar-graspo-3.webp': 12.8,
}

/* A Stream thumbnail for a video id at its chosen frame (the first frame when none is listed). height = pixel height of the returned image. */
export const streamPoster = (id, { height = 720 } = {}) => streamThumbnail(id, { time: POSTER_FRAMES[id] ?? 0, height })
