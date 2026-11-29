import { useReveal } from '../../../lib/useReveal.js'

/* Case-study and Scale sections: visible in the server HTML, hidden only while far below the fold, revealed before they arrive (shared controller: src/lib/useReveal.js).
   The arguments of the old observer-based hook are accepted and ignored so every caller keeps its signature. */
export function useInView() {
  return useReveal()
}
