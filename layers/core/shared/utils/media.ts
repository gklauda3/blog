// Audio formats a text can embed with the notation of an image.
const AUDIO_ADDRESS = /\.(mp3|ogg|oga|m4a|wav)$/i

/**
 * The links that announce the icon of the site in the head of a page. A
 * vector image has no fixed size and so cannot serve as the icon for a home
 * screen; any other image is offered for that as well.
 */
export function siteIconLinks(address: string | undefined): Array<{ rel: 'icon', href: string } | { rel: 'apple-touch-icon', href: string }> {
  if (!address) return []
  const extension = /\.([a-z0-9]+)$/i.exec(address.split(/[?#]/)[0] ?? '')?.[1]?.toLowerCase()
  const icon = { rel: 'icon' as const, href: address }
  return extension === 'svg' ? [icon] : [icon, { rel: 'apple-touch-icon' as const, href: address }]
}

/** `/uploads/2026/08/talk.mp3` → true; query and fragment do not count. */
export function isAudioAddress(address: string): boolean {
  return AUDIO_ADDRESS.test(address.split(/[?#]/)[0] ?? '')
}
