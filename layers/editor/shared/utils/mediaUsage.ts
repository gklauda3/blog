// Which files of the media library does no text refer to? Pure functions, so
// that the answer does not depend on where the texts come from.

/**
 * One spelling for comparing addresses: percent escapes decoded (whatever
 * their case, reserved characters included), `&amp;` resolved, characters in
 * their composed form. A text and a file name that mean the same address are
 * equal after it.
 */
export function plainAddressText(text: string): string {
  return text
    .replace(/(?:%[0-9a-f]{2})+/gi, (run) => {
      try {
        return decodeURIComponent(run)
      } catch {
        return run
      }
    })
    .replace(/&amp;/g, '&')
    .normalize('NFC')
}

/** The address of a file in the spelling the comparison uses. */
export function mediaAddresses(url: string): string[] {
  return [plainAddressText(url)]
}

// Everything from a slash up to a character that ends an address in Markdown,
// YAML or HTML.
const ADDRESS = /\/[^\s"'<>()[\]]+/g

/**
 * Every local address the texts might mention: of each run of characters that
 * starts with a slash, all its ends that start with a slash themselves. So
 * `https://example.org/uploads/a.avif` yields `/uploads/a.avif` as well.
 * Expects texts in the spelling of `plainAddressText`.
 */
export function collectAddresses(plainTexts: string[]): Set<string> {
  const found = new Set<string>()
  for (const text of plainTexts) {
    for (const [token] of text.matchAll(ADDRESS)) {
      for (let at = token.indexOf('/'); at !== -1; at = token.indexOf('/', at + 1)) found.add(token.slice(at))
    }
  }
  return found
}

/**
 * Does one of the addresses occur in one of the texts, however it is
 * delimited and with or without its leading slash? Both sides in the spelling
 * of `plainAddressText`.
 */
export function isMentioned(addresses: string[], plainTexts: string[]): boolean {
  const needles = addresses.map(address => address.replace(/^\/+/, ''))
  return plainTexts.some(text => needles.some(needle => text.includes(needle)))
}

/**
 * The first `limit` items none of whose addresses occurs in the texts, in the
 * order given, and whether there are more. The collected addresses sort out
 * what is used without reading the texts again; only what they do not know is
 * searched for literally, so that an unusual spelling never makes a used file
 * look unused.
 */
export function unusedMedia<T>(items: T[], addressesOf: (item: T) => string[], texts: string[], limit: number): { unused: T[], more: boolean } {
  const plainTexts = texts.map(plainAddressText)
  const known = collectAddresses(plainTexts)
  const unused: T[] = []
  for (const item of items) {
    const addresses = addressesOf(item)
    if (addresses.some(address => known.has(address)) || isMentioned(addresses, plainTexts)) continue
    if (unused.length === limit) return { unused, more: true }
    unused.push(item)
  }
  return { unused, more: false }
}
