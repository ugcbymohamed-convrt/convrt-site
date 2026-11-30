/* THE ELYON DUBAI CASE-STUDY GALLERY: the 16 selected paid ads behind "We've produced 160+ creatives for Elyon Dubai." (src/components/elyon/ElyonGallery.jsx, the Elyon case study in all four languages) and the Elyon row of the
   Creator Showcase's "Long-term clients" filter (src/components/ourwork/LongTermClients.jsx).

   ONE inventory for every language: the footage keeps its own spoken language (English) and its original frames as posters; only the interface (heading, tab names, accessible names) is translated.
   The source of truth is the owner's ELYON.zip (30 Nov 2026), whose four folders give the categories and the order inside each (the video numbers in the file names). The raw ZIP and the source MP4s are NOT in
   this repository. Posters: scripts/elyon-gallery-posters.py -> public/showcase/elyon-gallery/<id>.webp (+ responsive variants from scripts/optimize-images.py). Videos: Cloudflare Stream (src/lib/streamHost.js plays
   them from the account's own customer hostname). docs/elyon-gallery.md has the folder -> id -> Stream id table and how to add or replace a video.

   RULES. The partnership total ("160+ creatives", ELYON_METRICS in src/caseStudies/data.js) is NOT the number of videos here: these are SELECTED EXAMPLES. No per-ad result, view count, title, caption, creator name or
   performance claim is attached to any clip (no approved evidence identifies a result with an exact clip). Tab order (owner, 30 Nov 2026): Lifestyle & social first and selected on every fresh load, then Street
   interviews, On-camera comparisons, Discount offers. Street interviews holds three clips: the fourth file of that folder was a byte-identical copy of Video #8 (same MD5), so it is not a fourth video.
   One clip already existed on Stream (discount-4 = "Video #8_ Faceless UGC - Eid Offer", byte size identical, the same asset the case study's first phone used); the other fourteen were uploaded on 30 Nov 2026,
   the 4K files first scaled to 1080 x 1920 (H.264, CRF 18). */

export const ELYON_GALLERY_CATEGORIES = ['lifestyle', 'street', 'comparison', 'discount']

export const ELYON_GALLERY = [
  { id: 'lifestyle-1', category: 'lifestyle', stream: 'a415944fd1870ac3a8147cd6ceec3b0f', poster: '/showcase/elyon-gallery/lifestyle-1.webp', alt: "A man in a white shirt and sunglasses standing beside a black car at a petrol station." },
  { id: 'lifestyle-2', category: 'lifestyle', stream: '106223e24c5209745427cbac18dd9133', poster: '/showcase/elyon-gallery/lifestyle-2.webp', alt: "A smiling man in a dark shirt holding a phone on a café terrace, with the caption “specifically?”." },
  { id: 'lifestyle-3', category: 'lifestyle', stream: 'ee90f7411dadc750a0b63e6ff78d6f1e', poster: '/showcase/elyon-gallery/lifestyle-3.webp', alt: "A man in sunglasses sitting at a seaside café table with a small cup, with the caption “compliments.”." },
  { id: 'lifestyle-4', category: 'lifestyle', stream: '7c41f4f3fe46261fe661a98c36c6ec05', poster: '/showcase/elyon-gallery/lifestyle-4.webp', alt: "A man in sunglasses and a light jacket, sitting in a car and holding up a small perfume bottle, with the caption “No seriously”." },
  { id: 'street-1', category: 'street', stream: '0aa5a90c53d3afe89e531f2988a162d0', poster: '/showcase/elyon-gallery/street-1.webp', alt: "A smiling woman in a white top and denim shorts on a city square, one hand raised, reacting during a street interview." },
  { id: 'street-2', category: 'street', stream: 'c72427d4e81d7db890f16ae6d83d2165', poster: '/showcase/elyon-gallery/street-2.webp', alt: "A woman in a green dress on a city street, under the headline “Her reaction says it all…” and the caption “compliment”." },
  { id: 'street-3', category: 'street', stream: '250a5720d7e8d996dd59da35e8337ead', poster: '/showcase/elyon-gallery/street-3.webp', alt: "A man in a white T-shirt on a street holding a hand to his nose, with the caption “notes”." },
  { id: 'street-4', category: 'street', stream: '0905b814e2ba3950197b5bfe1cefae38', poster: '/showcase/elyon-gallery/street-4.webp', alt: "A smiling man in a beige polo shirt holding a microphone on a street, with the caption “SPEECHLESS”." },
  { id: 'comparison-1', category: 'comparison', stream: '7638897d79ac1a2795680a85a2f69281', poster: '/showcase/elyon-gallery/comparison-1.webp', alt: "A presenter holding a perfume bottle beside a whiteboard that compares “Other” and “Elyon” (oil, ageing, longevity, projection, compliments, price), with the caption “the longevity”." },
  { id: 'comparison-2', category: 'comparison', stream: '6d8a6d9a9d0e13591a5543caf4e60760', poster: '/showcase/elyon-gallery/comparison-2.webp', alt: "A presenter holding a perfume bottle beside a whiteboard that compares “Other” and “Elyon” sprays, millilitres and bottle life, with the caption “40% oil”." },
  { id: 'comparison-3', category: 'comparison', stream: 'a749508bc2d3b6f216c183e5cf382321', poster: '/showcase/elyon-gallery/comparison-3.webp', alt: "A smiling presenter pointing at the camera in a living room, with three perfume bottles on the table and the caption “Then I discovered”." },
  { id: 'comparison-4', category: 'comparison', stream: 'a26b6ab5952b2b86be592e67098dd40d', poster: '/showcase/elyon-gallery/comparison-4.webp', alt: "A presenter holding up an Elyon perfume bottle toward the camera, with the “ELYON Hand made in Dubai” mark in the foreground." },
  { id: 'discount-1', category: 'discount', stream: '1beeef747981382ca5c2d67a1edf0450', poster: '/showcase/elyon-gallery/discount-1.webp', alt: "A close-up of two hands holding an orange-and-silver perfume bottle, with the caption “and feminine”." },
  { id: 'discount-2', category: 'discount', stream: '0d80349dcc1cc6ad7f1628c84869c6ac', poster: '/showcase/elyon-gallery/discount-2.webp', alt: "A smiling man holding a perfume bottle in front of a sea view, with the caption “moment”." },
  { id: 'discount-3', category: 'discount', stream: '11eae57c655feed61aa0e475415c7772', poster: '/showcase/elyon-gallery/discount-3.webp', alt: "A presenter holding a perfume bottle at a wooden table, with more bottles beside him." },
  { id: 'discount-4', category: 'discount', stream: 'fa02007b36fae2b3bb68c97cdd00e9fc', poster: '/showcase/elyon-gallery/discount-4.webp', alt: "Three perfume bottles on an ornate table, under the text “Special Eid offer on Elyon perfumes”, with a hand reaching in." },
]

export const elyonCategory = (id) => ELYON_GALLERY.filter((v) => v.category === id)
