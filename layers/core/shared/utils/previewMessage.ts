// Messages between the editor and the preview in the iframe. Both live on
// the same origin; the receivers check the sender anyway.

export const PREVIEW_READY = 'blog-preview-ready'
export const PREVIEW_UPDATE = 'blog-preview-update'

export type PreviewView = 'post' | 'list'

/** What the editor knows about a post before it is saved. */
export interface PostDraft {
  postId: number
  slug: string
  title: string
  description: string
  date: string
  image: string
  categories: string[]
  tags: string[]
  featured: boolean
  featuredImage: string
  pinned: boolean
  markdown: string
}

export interface PreviewUpdateMessage {
  type: typeof PREVIEW_UPDATE
  view: PreviewView
  draft: PostDraft
}

export function isPreviewUpdate(data: unknown): data is PreviewUpdateMessage {
  return typeof data === 'object' && data !== null && (data as { type?: unknown }).type === PREVIEW_UPDATE
}

/** Separates the front matter (between two `---` lines) from the text of a Markdown file. */
export function stripFrontmatter(raw: string): string {
  const match = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw)
  return (match ? raw.slice(match[0].length) : raw).replace(/^(?:\r?\n)+/, '')
}

export function emptyDraft(postId: number, date: string): PostDraft {
  return {
    postId,
    slug: '',
    title: '',
    description: '',
    date,
    image: '',
    categories: [],
    tags: [],
    featured: false,
    featuredImage: '',
    pinned: false,
    markdown: ''
  }
}
