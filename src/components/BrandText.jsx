import { BRAND_NAME } from '../brand.js'

/* Keeps the brand name's capitalisation inside labels that CSS draws in capitals (eyebrows with `uppercase`). The text in the HTML is always
   "CONVRT Studio"; without this the screen would show "CONVRT STUDIO", one of the incorrect spellings (see src/brand.js). Anything that is not a string
   containing the brand is returned untouched. */
export default function BrandText({ children }) {
  if (typeof children !== 'string' || !children.includes(BRAND_NAME)) return children
  return (
    <>
      {children.split(BRAND_NAME).flatMap((part, i) => [i > 0 ? <span key={i} className="normal-case">{BRAND_NAME}</span> : null, part])}
    </>
  )
}
