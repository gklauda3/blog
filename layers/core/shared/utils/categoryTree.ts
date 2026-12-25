import { termSlug } from './postRoute'

// The tree of the categories
//
// A post only names its categories. Which category belongs to which is in
// one file of the site, `content/categories.yml`: a list of names, each with
// the name of its parent, in the order they are shown. Moving a category in
// the tree therefore changes that one file and no post.
//
// Two names are the same category when their slugs are: the address of a
// category carries the slug.

/** One line of `categories.yml`. Without `parent` the category stands at the top. */
export interface CategoryEntry {
  name: string
  parent?: string
}

export interface CategoryNode {
  name: string
  // Posts of the category itself or of one below it; every post counts once.
  count: number
  children: CategoryNode[]
}

/** A category as one row of the tree written out from top to bottom. */
export interface CategoryRow {
  name: string
  count: number
  // 0 at the top.
  depth: number
  // Place among the categories with the same parent, from 0.
  index: number
  siblings: number
  parent?: string
  hasChildren: boolean
}

export type CategoryShift = 'up' | 'down' | 'in' | 'out'

/** Where a moved category lands: in front of or behind another one, or as its last child. */
export type CategoryDrop = 'before' | 'after' | 'inside'

interface Branch {
  name: string
  children: Branch[]
}

/**
 * The entries as a tree that holds together whatever the file says: every
 * category once, a parent that does not exist or that would close a circle is
 * dropped (the category then stands at the top). `used` are names that posts
 * carry; those the file does not know are added at the top, sorted by name.
 */
function branches(entries: readonly CategoryEntry[], used: readonly string[] = [], locale?: string): Branch[] {
  const bySlug = new Map<string, CategoryEntry>()
  for (const entry of entries) {
    const slug = termSlug(entry.name)
    if (slug && !bySlug.has(slug)) bySlug.set(slug, entry)
  }
  const extra = new Map<string, string>()
  for (const name of used) {
    const slug = termSlug(name)
    if (slug && !bySlug.has(slug) && !extra.has(slug)) extra.set(slug, name)
  }
  for (const name of [...extra.values()].sort((a, b) => a.localeCompare(b, locale))) bySlug.set(termSlug(name), { name })

  const parentOf = (slug: string): string | undefined => {
    const parent = bySlug.get(slug)?.parent
    const parentSlug = parent ? termSlug(parent) : ''
    return parentSlug && parentSlug !== slug && bySlug.has(parentSlug) ? parentSlug : undefined
  }
  // A category that is its own ancestor would never be reached from the top.
  const closesCircle = (slug: string): boolean => {
    const seen = new Set([slug])
    for (let at = parentOf(slug); at; at = parentOf(at)) {
      if (seen.has(at)) return true
      seen.add(at)
    }
    return false
  }

  const nodes = new Map<string, Branch>()
  for (const [slug, entry] of bySlug) nodes.set(slug, { name: entry.name, children: [] })
  const roots: Branch[] = []
  for (const [slug, node] of nodes) {
    const parent = closesCircle(slug) ? undefined : parentOf(slug)
    const siblings = parent ? nodes.get(parent)?.children : roots
    ;(siblings ?? roots).push(node)
  }
  return roots
}

function toEntries(roots: Branch[]): CategoryEntry[] {
  const entries: CategoryEntry[] = []
  const walk = (nodes: Branch[], parent?: string) => {
    for (const node of nodes) {
      entries.push(parent ? { name: node.name, parent } : { name: node.name })
      walk(node.children, node.name)
    }
  }
  walk(roots)
  return entries
}

/**
 * The entries in the form the file is written in: cleaned up (see `branches`),
 * every category directly followed by the ones below it.
 */
export function normalizeCategories(entries: readonly CategoryEntry[], used: readonly string[] = [], locale?: string): CategoryEntry[] {
  return toEntries(branches(entries, used, locale))
}

/** The slugs of a category and of everything below it. Empty if the tree does not know it. */
export function categoryBranch(entries: readonly CategoryEntry[], slug: string): Set<string> {
  const found = new Set<string>()
  const collect = (node: Branch) => {
    found.add(termSlug(node.name))
    node.children.forEach(collect)
  }
  const search = (nodes: Branch[]): boolean => nodes.some((node) => {
    if (termSlug(node.name) !== slug) return search(node.children)
    collect(node)
    return true
  })
  search(branches(entries))
  return found
}

/** Name of a category as the tree writes it; undefined if the tree does not know the slug. */
export function categoryName(entries: readonly CategoryEntry[], slug: string): string | undefined {
  return entries.find(entry => termSlug(entry.name) === slug)?.name
}

/**
 * The tree with the number of posts of every category. A post counts for
 * each of its categories and for everything above them, but only once each.
 */
export function categoryTree(entries: readonly CategoryEntry[], posts: ReadonlyArray<{ categories?: readonly string[] }>, locale?: string): CategoryNode[] {
  const roots = branches(entries, posts.flatMap(post => post.categories ?? []), locale)

  const above = new Map<string, string[]>()
  const trace = (nodes: Branch[], path: string[]) => {
    for (const node of nodes) {
      const own = [...path, termSlug(node.name)]
      above.set(termSlug(node.name), own)
      trace(node.children, own)
    }
  }
  trace(roots, [])

  const counts = new Map<string, number>()
  for (const post of posts) {
    const hit = new Set((post.categories ?? []).flatMap(name => above.get(termSlug(name)) ?? []))
    for (const slug of hit) counts.set(slug, (counts.get(slug) ?? 0) + 1)
  }

  const build = (nodes: Branch[]): CategoryNode[] => nodes.map(node => ({
    name: node.name,
    count: counts.get(termSlug(node.name)) ?? 0,
    children: build(node.children)
  }))
  return build(roots)
}

/** The tree without the categories that have no post, for the public site. */
export function withoutEmptyCategories(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.filter(node => node.count > 0).map(node => ({ ...node, children: withoutEmptyCategories(node.children) }))
}

/** The tree as rows from top to bottom. */
export function categoryRows(nodes: CategoryNode[]): CategoryRow[] {
  const rows: CategoryRow[] = []
  const walk = (list: CategoryNode[], depth: number, parent?: string) => {
    list.forEach((node, index) => {
      rows.push({ name: node.name, count: node.count, depth, index, siblings: list.length, parent, hasChildren: node.children.length > 0 })
      walk(node.children, depth + 1, node.name)
    })
  }
  walk(nodes, 0)
  return rows
}

// --- Moving ------------------------------------------------------------------

/** Takes a category out of the tree, with everything below it. */
function detach(roots: Branch[], slug: string): Branch | undefined {
  for (const [index, node] of roots.entries()) {
    if (termSlug(node.name) === slug) return roots.splice(index, 1)[0]
    const found = detach(node.children, slug)
    if (found) return found
  }
  return undefined
}

/** The list a category stands in, and its place there. */
function locate(roots: Branch[], slug: string, parent?: Branch): { list: Branch[], index: number, parent?: Branch } | undefined {
  for (const [index, node] of roots.entries()) {
    if (termSlug(node.name) === slug) return { list: roots, index, parent }
    const found = locate(node.children, slug, node)
    if (found) return found
  }
  return undefined
}

/**
 * Moves a category, with everything below it, next to or into another one.
 * A category cannot be moved into itself or below itself: the entries then
 * come back unchanged.
 */
export function moveCategory(entries: readonly CategoryEntry[], name: string, target: string, drop: CategoryDrop): CategoryEntry[] {
  const slug = termSlug(name)
  const targetSlug = termSlug(target)
  if (categoryBranch(entries, slug).has(targetSlug)) return normalizeCategories(entries)

  const roots = branches(entries)
  const moved = detach(roots, slug)
  const place = locate(roots, targetSlug)
  if (!moved || !place) return normalizeCategories(entries)

  const node = place.list[place.index]
  if (drop === 'inside') node?.children.push(moved)
  else place.list.splice(place.index + (drop === 'after' ? 1 : 0), 0, moved)
  return toEntries(roots)
}

/**
 * One step with the keyboard: up or down among the categories with the same
 * parent, in (below the category in front of it) or out (behind its parent).
 * A step that is not possible leaves the entries as they are.
 */
export function shiftCategory(entries: readonly CategoryEntry[], name: string, shift: CategoryShift): CategoryEntry[] {
  const roots = branches(entries)
  const place = locate(roots, termSlug(name))
  if (!place) return toEntries(roots)
  const { list, index, parent } = place
  const node = list[index]
  if (!node) return toEntries(roots)

  if (shift === 'up' && index > 0) {
    list.splice(index, 1)
    list.splice(index - 1, 0, node)
  } else if (shift === 'down' && index < list.length - 1) {
    list.splice(index, 1)
    list.splice(index + 1, 0, node)
  } else if (shift === 'in' && index > 0) {
    list.splice(index, 1)
    list[index - 1]?.children.push(node)
  } else if (shift === 'out' && parent) {
    const above = locate(roots, termSlug(parent.name))
    if (above) {
      list.splice(index, 1)
      above.list.splice(above.index + 1, 0, node)
    }
  }
  return toEntries(roots)
}

/** Whether a step with the keyboard would change anything. */
export function canShiftCategory(row: Pick<CategoryRow, 'index' | 'siblings' | 'depth'>, shift: CategoryShift): boolean {
  if (shift === 'up' || shift === 'in') return row.index > 0
  if (shift === 'down') return row.index < row.siblings - 1
  return row.depth > 0
}

/** Adds a category at the end of the top level; a name the tree already has changes nothing. */
export function addCategory(entries: readonly CategoryEntry[], name: string): CategoryEntry[] {
  return normalizeCategories([...entries, { name: name.trim() }])
}

/** Takes a category out of the tree; the ones below it move up to its parent, in its place. */
export function removeCategory(entries: readonly CategoryEntry[], name: string): CategoryEntry[] {
  const roots = branches(entries)
  const place = locate(roots, termSlug(name))
  if (!place) return toEntries(roots)
  const [removed] = place.list.splice(place.index, 1)
  if (removed) place.list.splice(place.index, 0, ...removed.children)
  return toEntries(roots)
}
