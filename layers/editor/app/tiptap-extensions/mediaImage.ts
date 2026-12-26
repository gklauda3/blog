import Image from '@tiptap/extension-image'

export interface MediaImageOptions {
  /** Whether the image stands inside a line of text (the option of the standard extension). */
  inline: boolean
  /** Replacement address for an image that does not load under its address. */
  resolveUrl: (url: string) => Promise<string | undefined>
}

// Image in the post text. Schema and Markdown stay those of the standard
// extension; only the rendering is custom: if an image does not load (freshly
// uploaded, site not rebuilt yet), it fetches it from the repository.
//
// That only works in a custom rendering with `ignoreMutation`: if the `src` of
// an ordinary editor image is changed from outside, the editor takes that for
// an input and redraws the image with the old address.
export const mediaImage = Image.extend<MediaImageOptions>({
  addOptions() {
    return {
      ...this.parent?.(),
      inline: true,
      resolveUrl: async () => undefined
    } as ReturnType<NonNullable<typeof this.parent>> & MediaImageOptions
  },

  addNodeView() {
    return ({ node }) => {
      // An address that ends in an audio format is a player on the site
      // (ContentMedia.vue); the editor shows the same.
      if (typeof node.attrs.src === 'string' && isAudioAddress(node.attrs.src)) {
        const audio = document.createElement('audio')
        audio.controls = true
        audio.preload = 'none'
        audio.src = node.attrs.src
        audio.className = 'block w-full'
        if (typeof node.attrs.alt === 'string') audio.setAttribute('aria-label', node.attrs.alt)
        return { dom: audio, ignoreMutation: () => true }
      }

      const dom = document.createElement('img')
      // The fallback for the rest of the document is to skip this image.
      dom.dataset.mediaFallback = 'own'

      let shown = ''
      let tried = ''

      const apply = (attrs: Record<string, unknown>) => {
        dom.alt = typeof attrs.alt === 'string' ? attrs.alt : ''
        if (typeof attrs.title === 'string' && attrs.title) dom.title = attrs.title
        else dom.removeAttribute('title')

        const src = typeof attrs.src === 'string' ? attrs.src : ''
        if (src !== shown) {
          shown = src
          dom.src = src
        }
      }

      dom.addEventListener('error', () => {
        const src = shown
        if (!src || tried === src) return
        tried = src
        this.options.resolveUrl(src).then((replacement) => {
          if (replacement && shown === src) dom.src = replacement
        }).catch(() => {})
      })

      apply(node.attrs)

      return {
        dom,
        update: (updated) => {
          if (updated.type !== node.type) return false
          apply(updated.attrs)
          return true
        },
        ignoreMutation: () => true
      }
    }
  }
})
