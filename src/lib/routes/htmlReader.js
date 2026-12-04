/* Minimal HTML reader for the site's own prerendered pages (the index.html files under dist).
   The pages come from React's renderToString, so the markup is well formed; this is a small tree builder, not a general-purpose parser.
   No dependencies on purpose: the submission job and the production build run it on a plain `node` with only the repository checked out. */

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])
const RAW_TEXT = new Set(['script', 'style'])

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', copy: '©', middot: '·', times: '×', bull: '•' }
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : m
    }
    return ENTITIES[e.toLowerCase()] ?? m
  })
}

const TOKEN = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+|<)/gi
const ATTR = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g

function parseAttrs(src) {
  const attrs = {}
  for (const m of src.matchAll(ATTR)) attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '')
  return attrs
}

/* → { tag:'#root', children:[ {tag, attrs, children} | {text} ] } */
export function parseHtml(html) {
  const root = { tag: '#root', attrs: {}, children: [] }
  const stack = [root]
  const lower = html.toLowerCase()
  TOKEN.lastIndex = 0
  for (let m; (m = TOKEN.exec(html)); ) {
    const top = stack[stack.length - 1]
    if (m[2]) {
      const tag = m[2].toLowerCase()
      if (m[1]) {
        // Close tag: pop to the nearest open element with this name (tolerates stray unclosed inline tags).
        for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break }
      } else {
        const node = { tag, attrs: parseAttrs(m[3] ?? ''), children: [] }
        top.children.push(node)
        if (RAW_TEXT.has(tag) && !m[4]) {
          // <script>/<style>: everything up to the matching close tag is one raw text node.
          const start = TOKEN.lastIndex
          const end = lower.indexOf(`</${tag}`, start)
          const stop = end === -1 ? html.length : end
          if (stop > start) node.children.push({ text: html.slice(start, stop), raw: true })
          TOKEN.lastIndex = stop
        } else if (!VOID.has(tag) && !m[4]) {
          stack.push(node)
        }
      }
    } else if (m[5] !== undefined) {
      top.children.push({ text: decodeEntities(m[5]) })
    }
  }
  return root
}

export function walk(node, visit) {
  if (visit(node) === false) return
  for (const c of node.children ?? []) if (c.tag) walk(c, visit)
}

export const find = (node, pred) => { const out = []; walk(node, (n) => { if (n.tag && pred(n)) out.push(n) }); return out }
export const rawText = (node) => (node.children ?? []).map((c) => (c.text ?? rawText(c))).join('')
export const squish = (s) => s.replace(/\s+/g, ' ').trim()
