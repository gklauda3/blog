// Prepares an image for uploading: downscale and convert to AVIF, unless the
// upload asks to keep the file as it is.
//
// Photos from a camera or phone are much larger than a blog page shows them;
// in the repository they would slow down every fetch. AVIF is considerably
// smaller than JPEG or PNG at the same quality. Browsers usually cannot write
// it themselves via the canvas, so a WebAssembly component encodes it
// (libavif via @jsquash/avif). It is loaded only on the first upload.

/** Longest edge of an uploaded image in pixels. */
export const MEDIA_MAX_EDGE = 1600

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
}

/** Texts for the errors of `prepareImage`, in the language of the interface. */
export interface PrepareImageMessages {
  convert: string
}

/**
 * `limit: false` keeps the file untouched: a print template or a map is
 * meant to be downloaded in its own size and format.
 */
export async function prepareImage(file: File, messages: PrepareImageMessages, options: { limit: boolean } = { limit: true }): Promise<PreparedImage> {
  if (!options.limit || !CONVERTIBLE.includes(file.type)) {
    return { blob: file, type: file.type, width: 0, height: 0, converted: false }
  }

  // `from-image` rotates photos the way their EXIF data demands.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MEDIA_MAX_EDGE / Math.max(bitmap.width, bitmap.height))

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error(messages.convert)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const { default: encode } = await import('@jsquash/avif/encode')
  const buffer = await encode(context.getImageData(0, 0, canvas.width, canvas.height), {
    quality: AVIF_QUALITY,
    speed: AVIF_SPEED
  })

  return {
    blob: new Blob([buffer], { type: 'image/avif' }),
    type: 'image/avif',
    width: canvas.width,
    height: canvas.height,
    converted: true
  }
}
