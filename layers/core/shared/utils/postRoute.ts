export interface PostRef {
  postId: number
  stem: string
}

/** `posts/2026-05-06-my-post` → `my-post` */
export function postSlug(stem: string): string {
  const fileName = stem.split('/').pop() ?? stem
  return fileName.replace(/^\d{4}-\d{2}-\d{2}-/, '')
}

// Addresses of the site end in a slash, as in the WordPress scheme: a static
// host serves a page as `<address>/index.html`, and links, canonical address
// and delivered address stay one and the same form.

/** Address of a post in the WordPress scheme: `/<id>/<slug>/` */
export function postPath(post: PostRef): string {
  return `/${post.postId}/${postSlug(post.stem)}/`
}

/**
 * An address inside the site in its one form, with the closing slash:
 * `/about` → `/about/`, `/about#team` → `/about/#team`. Addresses of other
 * sites and of files (`/feed.xml`) stay as they are. A file is what ends in
 * a dot and an extension with a letter in it: `/12/release-2.0` is a page.
 */
export function sitePath(to: string): string {
  if (!to.startsWith('/') || to.startsWith('//')) return to
  const cut = to.search(/[?#]/)
  const path = cut === -1 ? to : to.slice(0, cut)
  if (path.endsWith('/') || /\.[a-z0-9]*[a-z][a-z0-9]*$/i.test(path)) return to
  return `${path}/${to.slice(path.length)}`
}

/**
 * Full address of a page for `rel="canonical"`: the address of the site from
 * the settings plus the path of that page. Without a usable site address
 * there is none.
 */
export function canonicalUrl(siteUrl: string | undefined, path: string): string | undefined {
  const base = siteUrl?.trim().replace(/\/+$/, '')
  if (!base || !/^https?:\/\/[^/\s]+/i.test(base)) return undefined
  return `${base}${sitePath(path.startsWith('/') ? path : `/${path}`)}`
}

/**
 * Address of a picture for sharing (see `modules/share-images.ts`). Services
 * that show a shared link fetch it from outside: without a usable site
 * address there is none.
 */
export function shareImageUrl(siteUrl: string | undefined, name: string | number): string | undefined {
  const base = siteUrl?.trim().replace(/\/+$/, '')
  if (!base || !/^https?:\/\/[^/\s]+/i.test(base)) return undefined
  return `${base}/share/${name}.jpg`
}

const UMLAUTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

/** Address part for categories and tags. */
export function termSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[äöüß]/g, char => UMLAUTS[char] ?? char)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function termPath(kind: 'category' | 'tag', name: string): string {
  return `/${kind === 'category' ? 'category' : 'tag'}/${termSlug(name)}/`
}

export function listPath(page: number): string {
  return page <= 1 ? '/' : `/page/${page}/`
}

/** Address of a page of a category or a tag; `term` is its name or its slug. */
export function termPagePath(kind: 'category' | 'tag', term: string, page: number): string {
  return page <= 1 ? termPath(kind, term) : `${termPath(kind, term)}page/${page}/`
}

/** `"3"` → 3; anything that is not a whole number from `min` → undefined. */
export function pageParam(value: unknown, min = 1): number | undefined {
  const page = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : Number.NaN
  return Number.isInteger(page) && page >= min ? page : undefined
}

export function formatPostDate(date: string, locale = 'en-US'): string {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return date
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed)
}

interface Sortable {
  postId: number
  date: string
  pinned?: boolean
}

/** Newest first; on the same date the higher number. */
export function sortByDate<T extends Sortable>(posts: T[]): T[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date) || b.postId - a.postId)
}

/** Like `sortByDate`, but pinned posts come first. */
export function sortForList<T extends Sortable>(posts: T[]): T[] {
  return sortByDate(posts).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
}

export function pageCount(total: number, perPage: number): number {
  return Math.max(1, Math.ceil(total / perPage))
}

export function pageSlice<T>(items: T[], page: number, perPage: number): T[] {
  return items.slice((page - 1) * perPage, page * perPage)
}
