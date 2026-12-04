import { Component } from 'react'

/* Last line of defence against a blank page. React 18 unmounts the WHOLE tree when a render, effect or lazy-load error is not caught by a boundary, which left an empty
   <div id="root"> where a complete prerendered page had been (Search Console, 4 Dec 2026). With a boundary:

     - `snapshot` (the server-rendered markup captured by src/main.jsx before hydration): the page falls back to that exact markup, so users and crawlers still get the
       same content (static, links working) instead of nothing. It is the page's own HTML, never different content.
     - `fallback` (a node): a small piece of UI (or nothing) replaces only the part that failed, for optional features such as a lazily loaded gallery.

   The error is recorded in window.__hydrationErrors, like React's own recoverable hydration errors, so tests and monitoring can see it. */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    if (typeof window !== 'undefined') (window.__hydrationErrors ||= []).push(`boundary: ${String((error && error.message) || error)}`)
    if (typeof console !== 'undefined') console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    if (this.props.snapshot) return <div data-render-fallback="" dangerouslySetInnerHTML={{ __html: this.props.snapshot }} />
    return this.props.fallback ?? null
  }
}
