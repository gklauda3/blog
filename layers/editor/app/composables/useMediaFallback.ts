import { useEventListener } from '@vueuse/core'

/**
 * Catches images that do not load under their address and fetches them from
 * the repository. This mainly concerns freshly uploaded images: they are in
 * the repository, but the site only serves them after the next build.
 *
 * Applies to the whole document in which it is called (editor or preview).
 * Images in the visual editor take care of that themselves (`mediaImage`),
 * because the editor would reset images changed from outside.
 */
export function useMediaFallback() {
  const media = useMediaStore()

  // `error` does not bubble, hence in the capture phase on the document.
  useEventListener(document, 'error', (event) => {
    const image = event.target
    if (!(image instanceof HTMLImageElement) || image.dataset.mediaFallback) return

    const source = new URL(image.currentSrc || image.src, window.location.href)
    if (source.origin !== window.location.origin) return

    // Only one attempt per image, otherwise a really missing one would go round in circles.
    image.dataset.mediaFallback = 'tried'
    media.resolveUrl(source.pathname).then((replacement) => {
      if (replacement) image.src = replacement
    }).catch(() => {})
  }, { capture: true })
}
