import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

/* CRITICAL CSS for the prerendered pages (build step; see vite-plugin-static-routes.js).

   The site ships ONE stylesheet for every route (about 185 KB, 26 KB compressed), and a stylesheet in the <head> blocks the first paint until it has downloaded. Most of it is for other pages (measured: 80% unused
   on the homepage). Every public page is prerendered, so at build time we know exactly which classes each page's HTML uses:

   • `criticalCss(css, html)` keeps only the rules whose selector can match something in that page's HTML (every class and id the selector requires is present in the HTML; a selector with no class or id
     requirement, like `*`, `body`, `h1`, `::selection` or `[dir="rtl"]`, is always kept), including the same rules inside @media / @supports. @font-face, @keyframes and @property are kept whole.
   • `deferStylesheet(html, href)` puts those rules in an inline <style> and loads the full stylesheet WITHOUT blocking the first paint (a `preload` that becomes a stylesheet on load, with a <noscript> fallback). The full
     sheet follows right away and applies everything the page's scripts add later (menus, banners, states), so nothing is lost; rules are the same text in the same order, so the cascade outcome is identical.
   Conservative by design: when in doubt a rule stays. A class a script adds after hydration is not in the HTML, so its rule comes from the full stylesheet (milliseconds later, long before the scripts that add it run). */

const NEEDS_NOTHING = Symbol('no class or id required')

/* The classes and ids an author could have used in this HTML (attribute values, split on whitespace; a rare `class` built by a script is covered by the full sheet). */
export function usedNames(html) {
  const classes = new Set(); const ids = new Set()
  for (const m of html.matchAll(/\sclass\s*=\s*"([^"]*)"/g)) for (const c of m[1].split(/\s+/)) if (c) classes.add(decodeEntities(c))
  for (const m of html.matchAll(/\sid\s*=\s*"([^"]*)"/g)) ids.add(decodeEntities(m[1]))
  return { classes, ids }
}
const decodeEntities = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

/* For one complex selector: the classes and ids it REQUIRES (those outside any functional pseudo-class like :not() / :is() / :where() / :has(), whose arguments may be optional). */
function required(selector) {
  const need = { classes: [], ids: [] }
  selector.walk((n) => {
    if (n.type !== 'class' && n.type !== 'id') return
    for (let p = n.parent; p; p = p.parent) if (p.type === 'pseudo' && p.nodes?.length) return // inside :not(...) etc.
    ;(n.type === 'class' ? need.classes : need.ids).push(n.value)
  })
  return need.classes.length || need.ids.length ? need : NEEDS_NOTHING
}

function selectorMatches(selectorText, used, cache) {
  let parsed = cache.get(selectorText)
  if (!parsed) {
    parsed = []
    try { selectorParser((root) => root.each((sel) => parsed.push(required(sel)))).processSync(selectorText) } catch { parsed = [NEEDS_NOTHING] } // a selector we cannot parse is kept
    cache.set(selectorText, parsed)
  }
  return parsed.some((need) => need === NEEDS_NOTHING || (need.classes.every((c) => used.classes.has(c)) && need.ids.every((i) => used.ids.has(i))))
}

export function parseCss(css) { return postcss.parse(css) }

export function criticalCss(cssOrRoot, html, cache = new Map()) {
  const used = usedNames(html)
  const root = (typeof cssOrRoot === 'string' ? postcss.parse(cssOrRoot) : cssOrRoot.clone())
  const prune = (container) => {
    container.each((node) => {
      if (node.type === 'rule') {
        if (!selectorMatches(node.selector, used, cache)) node.remove()
      } else if (node.type === 'atrule') {
        if (/^(font-face|keyframes|-webkit-keyframes|property|charset|import|layer)$/i.test(node.name)) return
        if (node.nodes) { prune(node); if (!node.nodes.length) node.remove() }
      }
    })
  }
  prune(root)
  return root.toString()
}

/* Replaces the render-blocking <link rel="stylesheet" href="${href}"> in a prerendered page by the inline critical rules + a non-blocking load of the full file. */
export function deferStylesheet(html, href, critical) {
  const tag = new RegExp(`<link rel="stylesheet"([^>]*?) href="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"([^>]*)>`)
  const m = tag.exec(html)
  if (!m) return html
  const attrs = `${m[1]}${m[2]}`.trim() // e.g. crossorigin
  const link = (rel, extra = '') => `<link rel="${rel}"${attrs ? ` ${attrs}` : ''} href="${href}"${extra}>`
  const out = `<style data-critical>${critical.replace(/<\/style/gi, '<\\/style')}</style>` +
    `<link rel="preload" as="style"${attrs ? ` ${attrs}` : ''} href="${href}" onload="this.onload=null;this.rel='stylesheet'">` +
    `<noscript>${link('stylesheet')}</noscript>`
  return html.replace(m[0], () => out)
}
