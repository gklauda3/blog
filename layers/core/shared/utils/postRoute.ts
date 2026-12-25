export interface PostRef {
  postId: number
  stem: string
}

/** `posts/2026-05-06-my-post` → `my-post` */
export function postSlug(stem: string): string {
  const fileName = stem.split('/').pop() ?? stem
  return fileName.replace(/^\d{4}-\d{2}-\d{2}-/, '')
}

/** Address of a post in the WordPress scheme: `/<id>/<slug>` */
export function postPath(post: PostRef): string {
  return `/${post.postId}/${postSlug(post.stem)}`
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
  return `/${kind === 'category' ? 'category' : 'tag'}/${termSlug(name)}`
}

export function listPath(page: number): string {
  return page <= 1 ? '/' : `/page/${page}`
}

/** Address of a page of a category or a tag; `term` is its name or its slug. */
export function termPagePath(kind: 'category' | 'tag', term: string, page: number): string {
  return page <= 1 ? termPath(kind, term) : `${termPath(kind, term)}/page/${page}`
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
