import { Node } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    readMore: {
      insertReadMore: () => ReturnType
    }
  }
}

export const READ_MORE_MARKER = '<!--more-->'

export interface ReadMoreOptions {
  /** Label of the boundary in the editor, in the language of the interface. */
  label: string
}

// Excerpt boundary: the home page shows a post up to this point.
// In the file this is the comment `<!--more-->`, as usual in WordPress.
// Without a node of its own it would be lost when loading into the visual
// editor, because an HTML comment has no place in the document there.
export const readMore = Node.create<ReadMoreOptions>({
  name: 'readMore',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addOptions() {
    return { label: 'Read more from here' }
  },

  parseHTML() {
    return [{ tag: 'div[data-read-more]' }]
  },

  renderHTML() {
    return ['div', { 'data-read-more': '', 'class': 'read-more-marker' }, this.options.label]
  },

  addCommands() {
    return {
      insertReadMore: () => ({ commands }) => commands.insertContent({ type: this.name })
    }
  },

  markdownTokenizer: {
    name: 'readMore',
    level: 'block',

    start(src) {
      return src.search(/<!--\s*more\s*-->/)
    },

    tokenize(src) {
      const match = /^<!--\s*more\s*-->[ \t]*(?:\n+|$)/.exec(src)
      if (!match) return undefined
      return { type: 'readMore', raw: match[0] }
    }
  },

  parseMarkdown: () => ({ type: 'readMore' }),

  renderMarkdown: () => READ_MORE_MARKER
})
