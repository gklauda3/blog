// Translates between a post file and the editor. What all content files
// share (front matter, keeping foreign fields) is in `contentFile.ts`.

export const POSTS_DIR = 'posts'

const FILE_STEM = /^(\d{4}-\d{2}-\d{2})-(.+)$/

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** `2026-08-19-my-post` from date and slug. */
export function postFileStem(draft: Pick<PostDraft, 'date' | 'slug'>): string {
  return `${draft.date}-${draft.slug}`
}

/** Reads a post file. Date and slug come from the file name if the front matter does not name them. */
export function draftFromFile(stem: string, raw: string): PostDraft {
  const { data, markdown } = readContentFile(raw)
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
    isDraft: data.draft === true,
    markdown
  }
}

/** Writes the draft as a file; `existingRaw` is the previous version (see `writeContentFile`). */
export function serializePostFile(draft: PostDraft, existingRaw = ''): string {
  return writeContentFile(existingRaw, draft.markdown, (fields) => {
    fields.set('postId', draft.postId)
    fields.set('title', draft.title)
    fields.setOptional('description', draft.description, !draft.description)
    // The date is in quotation marks: without them YAML would read a date value
    // instead of a text, and the post would fail the schema validation.
    fields.setQuoted('date', draft.date)
    fields.setOptional('image', draft.image, !draft.image)
    fields.setOptional('featured', true, !draft.featured)
    // The slider image stays in the file while the post is not featured: the
    // star in the post list switches back and forth without losing it.
    fields.setOptional('featuredImage', draft.featuredImage, !draft.featuredImage)
    fields.setOptional('pinned', true, !draft.pinned)
    fields.setOptional('draft', true, !draft.isDraft)
    fields.setList('categories', draft.categories)
    fields.setList('tags', draft.tags)
  })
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
