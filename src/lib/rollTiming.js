/* Phones and tablets (below 1024 px; owner, Nov 2026 round 3): the highlighted word is READ for about one second before it rolls on, a little longer for a longer phrase (the allowance grows with its length so
   "captent l'attention" or "marquent les esprits" can be read), then the same smooth roll as before (ROLL_MS). The first word waits a bit longer so the headline is read once at rest. Wider screens keep the original timing. */
export const holdForWord = (word, first = false) => {
  const len = [...String(word ?? '')].length
  const base = Math.min(1700, Math.max(1000, 1000 + (len - 8) * 50))
  return first ? base + 300 : base
}
