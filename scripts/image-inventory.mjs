/* Prints the same-origin images that get responsive variants (scripts/optimize-images.py): the homepage hero posters of every language, and the posters of every homepage client-stage video.
   node scripts/image-inventory.mjs   → { posters: ['/portfolio/home-hero.webp', ...] } */
import { PORTFOLIO } from '../src/content/portfolio.js'
import { HOME_HERO, HOME_HERO_ES, HOME_HERO_FR, HOME_HERO_AR } from '../src/content/homeHero.js'

const posters = new Set(); const side = new Set() // side = the dimmed phones behind the centre one in a hero stage (they take a lower quality)
for (const v of [...HOME_HERO, ...HOME_HERO_ES, ...HOME_HERO_FR, ...HOME_HERO_AR]) if (v.poster?.startsWith('/')) { posters.add(v.poster); if (!/-main$/.test(v.id)) side.add(v.poster) }
for (const v of PORTFOLIO) if (v.showcase) { if (v.poster?.startsWith('/')) posters.add(v.poster); if (v.homeStagePoster) posters.add(v.homeStagePoster) }
console.log(JSON.stringify({ posters: [...posters].sort(), side: [...side].sort() }))
