// Prepares an image for uploading: convert it to AVIF at its own size and
// make the narrower versions the public pages load.
//
// AVIF is considerably smaller than JPEG or PNG at the same quality. Browsers
// usually cannot write it themselves via the canvas, so a WebAssembly
// component encodes it (libavif via @jsquash/avif). It is loaded only on the
// first upload.
//
// A photo from a camera is much wider than a blog page shows it. The page
// therefore gets narrower versions next to the image (`photo.480.avif`, see
// `MEDIA_STEPS`), one for each step the image is wider than; the image itself
// stays what a click on it opens.

// 0 to 100. At 60, photos are hardly distinguishable from the original.
const AVIF_QUALITY = 60
// 0 (slow, small) to 10 (fast, larger).
const AVIF_SPEED = 6

// These formats are converted. SVG is vector, GIF can be animated, and
// AVIF is already at the target: they stay as they are.
const CONVERTIBLE = ['image/jpeg', 'image/png', 'image/webp']

export interface PreparedImage {
  blob: Blob
  type: string
  // 0 if the image was passed through unchanged
  width: number
  height: number
  converted: boolean
  // The narrower versions, each an AVIF of the given width.
  steps: Array<{ width: number, blob: Blob }>
}

/** Texts for the errors of `prepareImage`, in the language of the interface. */
export interface PrepareImageMessages {
  convert: string
}

/**
 * `keepOriginal` stores the file itself untouched: a print template or a map
 * is meant to be downloaded in its own format, and an icon has to stay a PNG.
 * The narrower versions are made all the same.
 */
export async function prepareImage(file: File, messages: PrepareImageMessages, options: { keepOriginal: boolean } = { keepOriginal: false }): Promise<PreparedImage> {
  if (!CONVERTIBLE.includes(file.type)) {
    return { blob: file, type: file.type, width: 0, height: 0, converted: false, steps: [] }
  }

  // `from-image` rotates photos the way their EXIF data demands.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const { default: encode } = await import('@jsquash/avif/encode')

  async function encodeAt(width: number): Promise<Blob> {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, width)
    canvas.height = Math.max(1, Math.round(bitmap.height * width / bitmap.width))
    const context = canvas.getContext('2d')
    if (!context) throw new Error(messages.convert)
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const buffer = await encode(context.getImageData(0, 0, canvas.width, canvas.height), {
      quality: AVIF_QUALITY,
      speed: AVIF_SPEED
    })
    return new Blob([buffer], { type: 'image/avif' })
  }

  try {
    const width = bitmap.width
    const height = bitmap.height
    const steps: PreparedImage['steps'] = []
    for (const step of MEDIA_STEPS) {
      if (step < width) steps.push({ width: step, blob: await encodeAt(step) })
    }

    if (options.keepOriginal) {
      return { blob: file, type: file.type, width: 0, height: 0, converted: false, steps }
    }
    return { blob: await encodeAt(width), type: 'image/avif', width, height, converted: true, steps }
  } finally {
    bitmap.close()
  }
}
