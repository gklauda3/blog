export interface ResolvedEmbed {
  provider: string
  // Address for the iframe; without it the box only links.
  src?: string
  // Aspect ratio of the player as a CSS value.
  aspect: string
}

/**
 * Turns the address of a video or recording into the player address.
 * Unknown providers are not embedded but linked.
 */
export function resolveEmbed(url: string): ResolvedEmbed {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return { provider: 'Link', aspect: '16 / 9' }
  }
  const host = parsed.hostname.replace(/^www\./, '')

  if (host === 'youtu.be' || host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    const videoId = host === 'youtu.be'
      ? parsed.pathname.slice(1)
      : parsed.searchParams.get('v') ?? parsed.pathname.split('/').pop() ?? ''
    return {
      provider: 'YouTube',
      src: videoId ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1` : undefined,
      aspect: '16 / 9'
    }
  }

  if (host.endsWith('mixcloud.com')) {
    return {
      provider: 'Mixcloud',
      src: `https://www.mixcloud.com/widget/iframe/?hide_cover=1&feed=${encodeURIComponent(parsed.pathname)}`,
      aspect: '16 / 5'
    }
  }

  if (host.endsWith('vimeo.com')) {
    const videoId = parsed.pathname.split('/').filter(Boolean).pop() ?? ''
    return {
      provider: 'Vimeo',
      src: videoId ? `https://player.vimeo.com/video/${encodeURIComponent(videoId)}?autoplay=1` : undefined,
      aspect: '16 / 9'
    }
  }

  return { provider: host, aspect: '16 / 9' }
}
