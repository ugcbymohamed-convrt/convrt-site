import { currentLocale } from './i18n/locale.js'
import PressLayout from './components/about/PressLayout.jsx'
import { pressContent } from './content/press.js'

/* COMPANY FACTS AND PRESS (/press, /es/press, /fr/press, /ar/press): one layout (src/components/about/PressLayout.jsx), the words in src/content/press.js (docs/brand-entity.md). */
export default function PressPage() {
  const locale = currentLocale()
  return <PressLayout content={pressContent(locale)} locale={locale} />
}
