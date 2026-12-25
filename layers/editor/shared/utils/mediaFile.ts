// Rules of the media library: which files it shows, what they are called and where they live.

export const UPLOADS_DIR = 'uploads'

const IMAGE_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  svg: 'image/svg+xml'
}

const EXTENSION_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg'
}

// Files that are not images, by extension: browsers do not report a type for
// all of them (a key file has none).
const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  mp3: 'audio/mpeg',
  asc: 'application/pgp-keys'
}

export type MediaKind = 'image' | 'audio' | 'file'

export const MEDIA_ACCEPT = [...Object.keys(EXTENSION_BY_TYPE), ...Object.keys(FILE_TYPES).map(extension => `.${extension}`)].join(',')

/** Largest file the media library accepts (after downscaling). */
export const MEDIA_MAX_BYTES = 2 * 1024 * 1024

/** Largest file it accepts when the image is kept as it is (print templates, maps), and for documents. */
export const MEDIA_MAX_ORIGINAL_BYTES = 10 * 1024 * 1024

/** Largest audio file it accepts. */
export const MEDIA_MAX_AUDIO_BYTES = 20 * 1024 * 1024

/** Widths of the smaller versions that can lie next to an image. */
export const MEDIA_STEPS = [480, 960, 1600] as const

/**
 * `photo.480.avif` next to `photo.avif` or `map.jpg`: a smaller version of an
 * image for narrow screens, not an image of its own. The media library does
 * not list such files.
 */
export function isMediaStep(path: string): boolean {
  const match = /\.(\d+)\.avif$/i.exec(path)
  return !!match && (MEDIA_STEPS as readonly number[]).includes(Number(match[1]))
}

export function fileExtension(name: string): string {
  return /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? ''
}

/** MIME type by extension; empty if the media library does not know the file as an image. */
export function imageType(name: string): string {
  return IMAGE_TYPES[fileExtension(name)] ?? ''
}

/** MIME type by extension; empty if the media library does not know the file. */
export function mediaType(name: string): string {
  const extension = fileExtension(name)
  return IMAGE_TYPES[extension] ?? FILE_TYPES[extension] ?? ''
}

/** What the media library takes a file for, by its name; undefined if it does not know it. */
export function mediaKind(name: string): MediaKind | undefined {
  const extension = fileExtension(name)
  if (IMAGE_TYPES[extension]) return 'image'
  if (FILE_TYPES[extension]?.startsWith('audio/')) return 'audio'
  return FILE_TYPES[extension] ? 'file' : undefined
}

/** The same for a file about to be uploaded: an image by its type, anything else by its name. */
export function uploadKind(file: { name: string, type: string }): MediaKind | undefined {
  if (EXTENSION_BY_TYPE[file.type]) return 'image'
  const kind = mediaKind(file.name)
  return kind === 'image' ? undefined : kind
}

export function extensionForType(type: string): string {
  return EXTENSION_BY_TYPE[type] ?? ''
}

/** `My Photo (1).JPG` → `my-photo-1`: file name without extension, fit for addresses. */
export function mediaBaseName(original: string): string {
  return termSlug(original.replace(/\.[a-z0-9]+$/i, '')).slice(0, 80) || 'file'
}

/** Storage as in WordPress: `uploads/2026/08` */
export function uploadDir(date: Date): string {
  return `${UPLOADS_DIR}/${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** `2026-08` for files under `uploads/2026/08/…`, otherwise empty. */
export function mediaMonth(path: string): string {
  const match = /^uploads\/(\d{4})\/(\d{2})\//.exec(path)
  return match ? `${match[1]}-${match[2]}` : ''
}

/** First free name: `photo.jpg`, then `photo-2.jpg`, `photo-3.jpg` … */
export function freeMediaName(base: string, extension: string, taken: (name: string) => boolean): string {
  let name = `${base}.${extension}`
  for (let count = 2; taken(name); count++) name = `${base}-${count}.${extension}`
  return name
}

/** File size in the number format of `locale` (`en-US`, `de-DE`). */
export function formatBytes(bytes: number, locale: string): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  const megabytes = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(bytes / 1024 / 1024)
  return `${megabytes} MB`
}

/** `2026-08` → `August 2026`, in the language of `locale` (`en-US`, `de-DE`). */
export function monthLabel(month: string, locale: string): string {
  const [year, index] = month.split('-')
  const date = new Date(Date.UTC(Number(year), Number(index) - 1, 1))
  if (Number.isNaN(date.getTime())) return month
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
}
