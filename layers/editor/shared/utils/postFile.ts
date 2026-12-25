import type { Document } from 'yaml'
import { isMap, parseDocument, Scalar } from 'yaml'

// A post file consists of front matter (YAML between two `---` lines) and the
// text. These functions translate between file and editor.

export const POSTS_DIR = 'posts'

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/
const FILE_STEM = /^(\d{4}-\d{2}-\d{2})-(.+)$/

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** `2026-08-19-my-post` from date and slug. */
export function postFileStem(draft: Pick<PostDraft, 'date' | 'slug'>): string {
  return `${draft.date}-${draft.slug}`
}

/** Path of the file below the content folder: `posts/2026-08-19-my-post.md` */
export function postFilePath(stem: string): string {
  return `${POSTS_DIR}/${stem}.md`
}

function splitFile(raw: string): { head: string, body: string } {
  const match = FRONTMATTER.exec(raw)
  if (!match) return { head: '', body: raw }
  return { head: match[1] ?? '', body: raw.slice(match[0].length) }
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value)
}

function asList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asText).filter(Boolean) : []
}

/** Reads a post file. Date and slug come from the file name if the front matter does not name them. */
export function draftFromFile(stem: string, raw: string): PostDraft {
  const { head, body } = splitFile(raw)
  const data = (parseDocument(head).toJS() ?? {}) as Record<string, unknown>
  const name = FILE_STEM.exec(stem)

  return {
    postId: Number(data.postId) || 0,
    slug: name?.[2] ?? stem,
    title: asText(data.title),
    description: asText(data.description),
    date: asText(data.date) || name?.[1] || '',
    image: asText(data.image),
    categories: asList(data.categories),
    tags: asList(data.tags),
    featured: data.featured === true,
    featuredImage: asText(data.featuredImage),
    pinned: data.pinned === true,
    markdown: body.replace(/^(?:\r?\n)+/, '').replace(/\s+$/, '')
  }
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Writes the draft as a file. `existingRaw` is the previous version: its
 * front matter is kept as far as the editor does not know it or has not
 * changed it. That way saving only changes the lines that really changed,
 * and foreign fields are not lost.
 */
export function serializePostFile(draft: PostDraft, existingRaw = ''): string {
  const { head } = splitFile(existingRaw)
  const doc: Document = parseDocument(head)
  // Empty or unusable front matter: start with an empty list of fields.
  if (!isMap(doc.contents)) doc.contents = doc.createNode({})
  const current = (doc.toJS() ?? {}) as Record<string, unknown>

  const set = (key: string, value: unknown) => {
    if (!same(current[key], value)) doc.set(key, value)
  }
  // Fields that are empty or switched off are not in the file at all.
  const setOptional = (key: string, value: unknown, empty: boolean) => {
    if (empty) doc.delete(key)
    else set(key, value)
  }

  // Lists are on one line: [one, two]
  const setList = (key: string, value: string[]) => {
    if (!same(current[key], value)) doc.set(key, doc.createNode(value, { flow: true }))
  }

  set('postId', draft.postId)
  set('title', draft.title)
  setOptional('description', draft.description, !draft.description)
  // The date is in quotation marks: without them YAML would read a date value
  // instead of a text, and the post would fail the schema validation.
  if (current.date !== draft.date) {
    const date = new Scalar(draft.date)
    date.type = Scalar.QUOTE_DOUBLE
    doc.set('date', date)
  }
  setOptional('image', draft.image, !draft.image)
  setOptional('featured', true, !draft.featured)
  setOptional('featuredImage', draft.featuredImage, !draft.featured || !draft.featuredImage)
  setOptional('pinned', true, !draft.pinned)
  setList('categories', draft.categories)
  setList('tags', draft.tags)

  const yaml = doc.toString({ lineWidth: 0, flowCollectionPadding: false }).trimEnd()
  return `---\n${yaml}\n---\n\n${draft.markdown.trim()}\n`
}

/** The field a draft fails on; the caller turns it into a text in the language of the interface. */
export type DraftProblem = 'title' | 'date' | 'slug' | 'postId'

/** Checks what must be right before saving. Returns the first objection. */
export function draftProblem(draft: PostDraft): DraftProblem | undefined {
  if (!draft.title.trim()) return 'title'
  if (!DATE_PATTERN.test(draft.date)) return 'date'
  if (!SLUG_PATTERN.test(draft.slug)) return 'slug'
  if (!Number.isInteger(draft.postId) || draft.postId < 1) return 'postId'
  return undefined
}
