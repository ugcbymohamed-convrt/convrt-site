/* Language-selector links on blog pages. An article's slug is different in every language, so the generic "same path in another language" rule (src/i18n/switch.js) would produce
   URLs that do not exist (/blog/<spanish-slug>). On a blog page the selector links to:
   • an article → the genuine translation of that article (same `translationGroup`) in each language; where there is none, that language's blog index if it has published articles
     (English always has one), otherwise the existing fallback (the language's homepage);
   • the blog index → each language's blog index when that language has published articles, otherwise the existing fallback.
   Every target is a published page, so the selector never links to a 404. Pure functions over the published metadata (src/lib/blog/posts.js). */

import { getPublishedArticles, getArticleMeta, getTranslations } from './posts.js'
import { articlePath, BLOG_DEFAULT_LOCALE } from './schema.js'

const ARTICLE_PATH = /^\/blog\/([a-z0-9]+(?:-[a-z0-9]+)*)$/

const indexOf = (code) => (code === BLOG_DEFAULT_LOCALE ? '/blog' : `/${code}/blog`)

export function blogAwareOptions(options, locale, basePath) {
  const article = ARTICLE_PATH.exec(basePath)
  if (basePath !== '/blog' && !article) return options

  let own = null
  let translations = []
  if (article) {
    const found = getArticleMeta(article[1], undefined, locale)
    if (!found || found.draft) return options
    own = found.meta
    translations = getTranslations(own)
  }

  return options.map((o) => {
    if (own && o.code === locale) return { ...o, href: articlePath(own.slug, locale), exact: true }
    const translated = translations.find((t) => (t.locale ?? BLOG_DEFAULT_LOCALE) === o.code)
    if (translated) return { ...o, href: articlePath(translated.slug, o.code), exact: true }
    if (o.code === BLOG_DEFAULT_LOCALE || getPublishedArticles(undefined, o.code).length > 0) return { ...o, href: indexOf(o.code), exact: true }
    return o
  })
}
