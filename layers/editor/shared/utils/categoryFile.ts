import type { Document } from 'yaml'
import { isMap, parseDocument } from 'yaml'

// Translates between `categories.yml` and the tree of the categories.

export const CATEGORIES_FILE = 'categories.yml'

/** The entries out of whatever the file holds; rows without a name are left out. */
export function categoriesFromData(data: unknown): CategoryEntry[] {
  const rows = (data as { categories?: unknown } | null)?.categories
  if (!Array.isArray(rows)) return []
  return rows.flatMap((row): CategoryEntry[] => {
    const name = typeof row?.name === 'string' ? row.name.trim() : ''
    if (!name) return []
    const parent = typeof row.parent === 'string' ? row.parent.trim() : ''
    return [parent ? { name, parent } : { name }]
  })
}

export function categoriesFromYaml(raw: string): CategoryEntry[] {
  return categoriesFromData(parseDocument(raw).toJS())
}

/** Writes the tree into the file; keys the tree does not know stay in it. */
export function serializeCategories(entries: readonly CategoryEntry[], existingRaw = ''): string {
  const doc: Document = parseDocument(existingRaw)
  // An empty or unusable file: start with an empty list of keys.
  if (!isMap(doc.contents)) doc.contents = doc.createNode({})
  doc.set('categories', entries.map(entry => entry.parent ? { name: entry.name, parent: entry.parent } : { name: entry.name }))
  return doc.toString({ lineWidth: 0 })
}
