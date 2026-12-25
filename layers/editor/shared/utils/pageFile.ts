// Translates between the file of a static page and the editor.

export const PAGES_DIR = 'pages'

// First path segments the site uses itself. A page with such a slug would
// never be reached, or would hide the route. `new` is free on the site, but
// the editor opens a new page under `/admin/page/new`.
export const RESERVED_PAGE_SLUGS = ['admin', 'search', 'category', 'tag', 'page', 'auth', 'api', 'new'] as const

/** Reads a page file. The slug is the file name. */
export function pageDraftFromFile(stem: string, raw: string): PageDraft {
  const { data, markdown } = readContentFile(raw)
  return {
    slug: stem,
    title: asText(data.title),
    description: asText(data.description),
    isDraft: data.draft === true,
    markdown
  }
}

/** Writes the draft as a file; `existingRaw` is the previous version (see `writeContentFile`). */
export function serializePageFile(draft: PageDraft, existingRaw = ''): string {
  return writeContentFile(existingRaw, draft.markdown, (fields) => {
    fields.set('title', draft.title)
    fields.setOptional('description', draft.description, !draft.description)
    fields.setOptional('draft', true, !draft.isDraft)
  })
}

/** The objection to a page draft; the caller turns it into a text in the language of the interface. */
export type PageDraftProblem = 'title' | 'slug' | 'reserved' | 'taken'

/**
 * Checks what must be right before saving. `otherSlugs` are the slugs of all
 * other pages: two pages cannot share an address.
 */
export function pageDraftProblem(draft: PageDraft, otherSlugs: readonly string[] = []): PageDraftProblem | undefined {
  if (!draft.title.trim()) return 'title'
  if (!SLUG_PATTERN.test(draft.slug)) return 'slug'
  if ((RESERVED_PAGE_SLUGS as readonly string[]).includes(draft.slug)) return 'reserved'
  if (otherSlugs.includes(draft.slug)) return 'taken'
  return undefined
}
