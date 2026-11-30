/* Prints the same-origin images that get responsive variants (scripts/optimize-images.py): the homepage hero posters of every language, the posters of every homepage client-stage video the Graspo gallery posters and the Elyon gallery posters.
   node scripts/image-inventory.mjs   → { posters: ['/portfolio/home-hero.webp', ...] } */
import { PORTFOLIO } from '../src/content/portfolio.js'
import { GRASPO_GALLERY } from '../src/content/graspoGallery.js'
import { ELYON_GALLERY } from '../src/content/elyonGallery.js'
import { HOME_HERO, HOME_HERO_ES, HOME_HERO_FR, HOME_HERO_AR } from '../src/content/homeHero.js'

const posters = new Set(); const side = new Set() // side = the dimmed phones behind the centre one in a hero stage (they take a lower quality)
for (const v of [...HOME_HERO, ...HOME_HERO_ES, ...HOME_HERO_FR, ...HOME_HERO_AR]) if (v.poster?.startsWith('/')) { posters.add(v.poster); if (!/-main$/.test(v.id)) side.add(v.poster) }
for (const v of PORTFOLIO) if (v.showcase) { if (v.poster?.startsWith('/')) posters.add(v.poster); if (v.homeStagePoster) posters.add(v.homeStagePoster) }
for (const v of GRASPO_GALLERY) posters.add(v.poster) // the Graspo case-study gallery posters (src/content/graspoGallery.js)
for (const v of ELYON_GALLERY) posters.add(v.poster) // the Elyon Dubai case-study gallery posters (src/content/elyonGallery.js)
console.log(JSON.stringify({ posters: [...posters].sort(), side: [...side].sort() }))
