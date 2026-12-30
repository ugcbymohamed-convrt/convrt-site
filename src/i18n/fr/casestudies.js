/* French sentences of the Graspo case study that are built from data (figures), so they cannot be plain dictionary keys. Same approach as src/i18n/es/casestudies.js:
   the figure comes from the data module, only the notation changes (decimal comma, no-break spaces). Wording approved by the owner (30 Dec 2026). */
import { localizeStat } from '../format.js'

const NBSP = '\u00a0'

/* "22K" → "22 000", "30K+" → "30 000" (the sentence says "plus de" for the "+"). */
const inFull = (stat) => {
  const m = /^(\d+)K\+?$/.exec(stat)
  if (!m) throw new Error(`casestudies (fr): unsupported following "${stat}"`)
  return localizeStat('fr', String(Number(m[1]) * 1000))
}

/* "6.27M" → "6,27 millions" */
const inMillions = (stat) => {
  const m = /^(\d+(?:\.\d+)?)M$/.exec(stat)
  if (!m) throw new Error(`casestudies (fr): unsupported view count "${stat}"`)
  return `${localizeStat('fr', m[1])}${NBSP}millions`
}

/* Graspo's audience note: the current following (src/lib/siteStats.js GRASPO_FOLLOWING). */
export const frGraspoFollowing = (f) =>
  `Depuis la période étudiée, les communautés Facebook et Instagram ont continué de grandir. Les comptes réunissent désormais ${inFull(f.facebook)} abonnés sur Facebook, ${inFull(f.instagram)} sur Instagram et ${inFull(f.tiktok)} sur TikTok, soit ${f.combined.endsWith('+') ? 'plus de ' : ''}${inFull(f.combined)} au total.`

/* Graspo's "100% organic on Instagram" note (src/caseStudies/data.js GRASPO_IG_SHORT). */
export const frGraspoOrganicProof = (igShort) =>
  `Les ${inMillions(igShort)} de vues sur Instagram ont toutes été obtenues grâce à la diffusion organique, sans dépense de promotion payante pour ces contenus.`
