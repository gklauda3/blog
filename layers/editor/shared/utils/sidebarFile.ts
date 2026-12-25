// Translates between the file of a sidebar box and the editor.

export const SIDEBAR_DIR = 'sidebar'

// The kinds of the `sidebar` collection (`layers/core/content/collections.ts`).
// Repeated here because that file belongs to the build and cannot be loaded
// in the browser.
export const SIDEBAR_BOX_KINDS = ['content', 'embed', 'channels', 'search', 'recent', 'categories'] as const
export type SidebarBoxKind = typeof SIDEBAR_BOX_KINDS[number]

/** What the editor knows about a sidebar box. */
export interface SidebarBoxDraft {
  kind: SidebarBoxKind
  order: number
  visible: boolean
  heading: string
  // Only for `embed`.
  url: string
  // Only for `content` and `embed`.
  markdown: string
}

/** Kinds that carry a text of their own; the others are filled by the site. */
export function boxHasText(kind: SidebarBoxKind): boolean {
  return kind === 'content' || kind === 'embed'
}

function asKind(value: unknown): SidebarBoxKind {
  return SIDEBAR_BOX_KINDS.find(kind => kind === value) ?? 'content'
}

export function emptyBoxDraft(kind: SidebarBoxKind, order: number): SidebarBoxDraft {
  return { kind, order, visible: true, heading: '', url: '', markdown: '' }
}

/** Reads a box file with the defaults of the schema. */
export function boxDraftFromFile(raw: string): SidebarBoxDraft {
  const { data, markdown } = readContentFile(raw)
  return {
    kind: asKind(data.kind),
    order: Number(data.order) || 0,
    visible: data.visible !== false,
    heading: asText(data.heading),
    url: asText(data.url),
    markdown
  }
}

/** Writes the draft as a file; `existingRaw` is the previous version (see `writeContentFile`). */
export function serializeBoxFile(draft: SidebarBoxDraft, existingRaw = ''): string {
  return writeContentFile(existingRaw, boxHasText(draft.kind) ? draft.markdown : '', (fields) => {
    fields.set('kind', draft.kind)
    fields.set('order', draft.order)
    fields.setOptional('visible', false, draft.visible)
    fields.setOptional('heading', draft.heading, !draft.heading)
    fields.setOptional('url', draft.url, draft.kind !== 'embed' || !draft.url)
  })
}

/** Only the `order` field changes; everything else in the file stays as it is. */
export function setBoxOrder(raw: string, order: number): string {
  const { markdown } = readContentFile(raw)
  return writeContentFile(raw, markdown, fields => fields.set('order', order))
}

export type BoxDraftProblem = 'url'

/** Checks what must be right before saving. Returns the first objection. */
export function boxDraftProblem(draft: SidebarBoxDraft): BoxDraftProblem | undefined {
  if (draft.kind === 'embed' && !/^https?:\/\/\S+$/.test(draft.url.trim())) return 'url'
  return undefined
}

/** First words of the text without Markdown markup, as a stand-in for a missing heading. */
export function boxExcerpt(markdown: string, length = 60): string {
  const text = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > length ? `${text.slice(0, length).trimEnd()} …` : text
}

/**
 * File name of a new box without extension: the next free number and a name,
 * `09-notice`. The name is the heading, or the kind for a box without one.
 */
export function freeBoxStem(draft: Pick<SidebarBoxDraft, 'kind' | 'heading'>, taken: readonly string[]): string {
  const numbers = taken.map(stem => Number(/^(\d+)-/.exec(stem)?.[1] ?? 0))
  const prefix = String(Math.max(0, ...numbers) + 1).padStart(2, '0')
  const base = `${prefix}-${termSlug(draft.heading).slice(0, 40).replace(/-+$/, '') || draft.kind}`
  let stem = base
  for (let count = 2; taken.includes(stem); count++) stem = `${base}-${count}`
  return stem
}
