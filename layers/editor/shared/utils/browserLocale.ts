/**
 * The first language of the browser that the editor has texts for. Compared is
 * the base language only: `de-AT` matches `de`. `undefined` if none matches.
 */
export function matchBrowserLocale<T extends string>(languages: readonly string[], available: readonly T[]): T | undefined {
  for (const language of languages) {
    const base = language.toLowerCase().split('-')[0]
    const match = available.find(code => code.toLowerCase() === base)
    if (match) return match
  }
  return undefined
}
