import { Fragment, useEffect, useRef, useState } from 'react'
import { trimDesktopNativeControls } from '../../lib/fullscreen.js'
import Img from '../ui/Img.jsx'

/* Article links use overflow-wrap: anywhere, so a long bare source URL wraps inside the reading column instead of widening the page on a phone
   (website audit 2026-12-21: 16 article pages were up to 951 px wide on a 390 px viewport). The destination (href) is unchanged. */

/* Renders the AST from lib/blog/markdown.js as semantic React elements with the blog's
   reading typography. Article text can't inject markup: everything is an element or text node,
   and link/media URLs were already restricted by `safeUrl`. */

const isExternal = (href) => /^https?:\/\//i.test(href) && !/^https?:\/\/(www\.)?convrt\.studio(\/|$)/i.test(href)

function Inline({ nodes }) {
  return nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return <Fragment key={i}>{n.v}</Fragment>
      case 'strong':
        return <strong key={i} className="font-semibold text-ink"><Inline nodes={n.c} /></strong>
      case 'em':
        return <em key={i}><Inline nodes={n.c} /></em>
      case 'code':
        return <code key={i} className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[0.9em] text-lime">{n.v}</code>
      case 'link':
        if (!n.href) return <Inline key={i} nodes={n.c} />
        return (
          <a
            key={i}
            href={n.href}
            title={n.title}
            {...(isExternal(n.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="font-medium text-lime underline decoration-lime/40 underline-offset-[5px] [overflow-wrap:anywhere] transition-colors hover:decoration-lime focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
          >
            <Inline nodes={n.c} />
          </a>
        )
      default:
        return null
    }
  })
}

const body = 'text-[17px] leading-[1.75] text-zinc-300 md:text-[18px]'

function Block({ b }) {
  switch (b.type) {
    case 'heading': {
      const H = b.level === 2 ? 'h2' : 'h3'
      const cls =
        b.level === 2
          ? 'mb-4 mt-14 scroll-mt-28 font-display text-[1.65rem] font-bold leading-[1.15] tracking-display text-ink first:mt-0 md:scroll-mt-32 md:text-[2rem]'
          : 'mb-3 mt-9 scroll-mt-28 font-display text-xl font-bold leading-snug tracking-snug text-ink md:scroll-mt-32 md:text-2xl'
      return (
        <>
          {/* old (pre-brand-standardisation) fragment ids keep landing on the section; same scroll offset as the heading */}
          {(b.legacyIds || []).map((old) => <span key={old} id={old} aria-hidden="true" className="block h-0 scroll-mt-28 md:scroll-mt-32" />)}
          <H id={b.id} className={cls}><Inline nodes={b.inline} /></H>
        </>
      )
    }
    case 'paragraph':
      return <p className={`my-5 ${body}`}><Inline nodes={b.inline} /></p>
    case 'list': {
      if (b.checklist) {
        /* Editorial checklist: a real list (announced as "list, N items"); the box is decorative, so nothing pretends to be a form control. */
        return (
          <ul role="list" className={`my-6 space-y-3 rounded-2xl border border-hairline bg-surface-1 p-5 sm:p-6 ${body}`}>
            {b.items.map((it, i) => (
              <li key={i} className="flex items-start gap-3.5">
                <span aria-hidden="true" className="mt-[0.32em] inline-flex h-[1.15em] w-[1.15em] shrink-0 items-center justify-center rounded-[5px] border border-lime/70 text-lime">
                  <svg viewBox="0 0 12 12" className="h-[0.7em] w-[0.7em]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5l2.5 2.5 4.5-5.5" /></svg>
                </span>
                <span className="min-w-0"><Inline nodes={it} /></span>
              </li>
            ))}
          </ul>
        )
      }
      const L = b.ordered ? 'ol' : 'ul'
      return (
        <L className={`my-5 space-y-2.5 pl-6 marker:text-lime ${b.ordered ? 'list-decimal' : 'list-disc'} ${body}`}>
          {b.items.map((it, i) => <li key={i} className="pl-1"><Inline nodes={it} /></li>)}
        </L>
      )
    }
    case 'blockquote':
      return (
        <blockquote className="my-8 border-l-2 border-lime pl-5 italic text-zinc-200">
          <Blocks blocks={b.children} />
        </blockquote>
      )
    case 'code':
      return (
        <pre className="my-6 overflow-x-auto rounded-2xl border border-hairline bg-surface-1 p-5 text-sm leading-relaxed text-zinc-200" tabIndex={0}>
          <code>{b.text}</code>
        </pre>
      )
    case 'hr':
      return <hr className="my-12 border-hairline" />
    case 'image':
      return (
        <figure className="my-9">
          <Img
            src={b.src}
            alt={b.alt}
            width={b.width}
            height={b.height}
            loading="lazy"
            decoding="async"
            style={b.width && b.height ? { aspectRatio: `${b.width} / ${b.height}` } : undefined}
            className="h-auto w-full rounded-2xl border border-hairline"
          />
          {b.caption && <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">{b.caption}</figcaption>}
        </figure>
      )
    case 'video':
      return (
        <figure className="my-9">
          <video
            ref={trimDesktopNativeControls}
            controls
            playsInline
            preload="metadata"
            poster={b.poster || undefined}
            aria-label={b.title}
            className="aspect-video w-full rounded-2xl border border-hairline bg-black"
          >
            <source src={b.src} />
          </video>
          {b.caption && <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">{b.caption}</figcaption>}
        </figure>
      )
    case 'youtube':
      return (
        <figure className="my-9">
          <div className="aspect-video overflow-hidden rounded-2xl border border-hairline bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${b.id}`}
              title={b.title}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="h-full w-full"
            />
          </div>
          {b.caption && <figcaption className="mt-3 text-sm leading-relaxed text-ink-muted">{b.caption}</figcaption>}
        </figure>
      )
    case 'callout':
      return (
        <aside className="my-9 rounded-2xl border border-lime/30 bg-lime/[0.06] p-5 md:p-6" role="note" aria-label={b.title || 'Note'}>
          {b.title && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-lime">{b.title}</p>}
          <div className="[&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
            <Blocks blocks={b.children} />
          </div>
        </aside>
      )
    case 'table':
      return <ScrollTable b={b} />
    default:
      return null
  }
}

/* A table that never breaks the page: on narrow screens it fits when it can and scrolls sideways inside its own box when it cannot,
   with a soft fade on the edge that still has columns to show (so hidden columns are discoverable). */
/* Column alignment in logical terms, so an Arabic (right-to-left) table starts on the right and its number columns end on the left. */
const ALIGN = { left: 'start', right: 'end', center: 'center' }

function ScrollTable({ b }) {
  const box = useRef(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    const el = box.current
    if (!el) return undefined
    const update = () => setMore(Math.abs(el.scrollLeft) + el.clientWidth < el.scrollWidth - 2)
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { el.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [])
  return (
    <div className="relative my-8">
      <div ref={box} className="overflow-x-auto rounded-2xl border border-hairline" tabIndex={0} role="region" aria-label="Table">
        {/* Links inside a table keep normal wrapping, so a wide table still scrolls inside its own box instead of squeezing its columns (article links elsewhere may break anywhere: website audit 2026-12-21) */}
        <table className="w-full border-collapse [&_a]:[overflow-wrap:normal] text-left text-[12.5px] leading-snug sm:min-w-[32rem] sm:text-[15px]">
          <thead className="bg-surface-2 text-ink">
            <tr>
              {b.header.map((h, i) => (
                <th key={i} scope="col" style={{ textAlign: ALIGN[b.aligns[i]] }} className="px-1 py-3 font-semibold sm:px-4">
                  <Inline nodes={h} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-zinc-300">
            {b.rows.map((r, ri) => (
              <tr key={ri} className="border-t border-hairline">
                {r.map((c, ci) => (
                  <td key={ci} style={{ textAlign: ALIGN[b.aligns[ci]] }} className="px-1 py-3 align-top sm:px-4">
                    <Inline nodes={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more && <div aria-hidden="true" className="pointer-events-none absolute inset-y-px right-px w-10 rounded-r-2xl bg-gradient-to-l from-canvas/95 to-transparent" />}
    </div>
  )
}

export function Blocks({ blocks }) {
  return blocks.map((b, i) => <Block key={i} b={b} />)
}

export default function ArticleBody({ blocks }) {
  return (
    <div className="max-w-[44rem]">
      <Blocks blocks={blocks} />
    </div>
  )
}
