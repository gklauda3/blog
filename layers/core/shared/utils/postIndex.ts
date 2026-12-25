import type { PostRef } from './postRoute'
import { sortByDate, termSlug } from './postRoute'

// The light index of all posts: everything a page needs to decide WHICH posts
// it shows (order, paging, terms, neighbours, search), without any text. The
// pages reduce it inside their data handlers, so that only the small result
// ends up in what a page ships.

export type TermKind = 'category' | 'tag'

export interface PostIndexEntry extends PostRef {
  title: string
  description?: string
  date: string
  pinned?: boolean
  featured?: boolean
  categories: string[]
  tags: string[]
}

/** Title and address of a post: all that a link to it needs. */
export interface PostLink extends PostRef {
  title: string
}

export interface TermCount {
  name: string
  count: number
}

export function toPostLink(post: PostLink): PostLink {
  return { postId: post.postId, stem: post.stem, title: post.title }
}

function termNames(post: Pick<PostIndexEntry, 'categories' | 'tags'>, kind: TermKind): string[] {
  return (kind === 'category' ? post.categories : post.tags) ?? []
}

/** The posts of a category or a tag, in the given order. */
export function postsOfTerm<T extends Pick<PostIndexEntry, 'categories' | 'tags'>>(posts: T[], kind: TermKind, slug: string): T[] {
  return posts.filter(post => termNames(post, kind).some(name => termSlug(name) === slug))
}

/**
 * Display name of a term. It is stored only on the posts; the address carries
 * the slug. The first post in the given order decides.
 */
export function termName(posts: Pick<PostIndexEntry, 'categories' | 'tags'>[], kind: TermKind, slug: string): string {
  for (const post of posts) {
    const found = termNames(post, kind).find(name => termSlug(name) === slug)
    if (found) return found
  }
  return slug
}

/** Terms with the number of their posts, sorted by name in the given language. */
export function countTerms(posts: Pick<PostIndexEntry, 'categories' | 'tags'>[], kind: TermKind, locale?: string): TermCount[] {
  const counts = new Map<string, number>()
  for (const post of posts) {
    for (const name of termNames(post, kind)) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts]
    .sort((a, b) => a[0].localeCompare(b[0], locale))
    .map(([name, count]) => ({ name, count }))
}

/** The `count` most recent posts as links. */
export function recentPosts(posts: PostIndexEntry[], count: number): PostLink[] {
  return sortByDate(posts).slice(0, count).map(toPostLink)
}

/**
 * The neighbours of a post by date, as links. `found` is false when no post
 * has that number.
 */
export function postNeighbours(posts: PostIndexEntry[], postId: number): { found: boolean, older?: PostLink, newer?: PostLink } {
  const sorted = sortByDate(posts)
  const index = sorted.findIndex(post => post.postId === postId)
  if (index < 0) return { found: false }

  // Sorted newest first: the older neighbour comes after.
  const older = sorted[index + 1]
  const newer = sorted[index - 1]
  return {
    found: true,
    older: older && toPostLink(older),
    newer: newer && toPostLink(newer)
  }
}

/**
 * Search over the index: titles, descriptions, categories and tags. The text
 * of the posts is not in the index and therefore not searched.
 */
export function searchPosts<T extends Pick<PostIndexEntry, 'title' | 'description' | 'categories' | 'tags'>>(posts: T[], term: string): T[] {
  const needle = term.trim().toLowerCase()
  if (!needle) return []
  return posts.filter(post =>
    [post.title, post.description, ...(post.categories ?? []), ...(post.tags ?? [])]
      .some(text => text?.toLowerCase().includes(needle))
  )
}

/** Puts rows into the order of `ids`; rows that are missing are left out. */
export function orderByIds<T extends { postId: number }>(rows: T[], ids: number[]): T[] {
  const byId = new Map(rows.map(row => [row.postId, row]))
  return ids.flatMap(id => byId.get(id) ?? [])
}
