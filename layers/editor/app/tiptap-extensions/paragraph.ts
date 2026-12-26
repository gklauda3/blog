import { Paragraph } from '@tiptap/extension-paragraph'

// Paragraph that keeps an image standing alone inside it.
//
// Out of the box the paragraph hands a lone image over as a node of its own,
// because the standard image is a block. Here images are inline, as Markdown
// has them (see useBlogEditorExtensions): an image may stand inside a line of
// text. A lone image outside a paragraph would then be invalid content, and
// the editor drops such a node at the next keystroke.
type ParagraphParser = NonNullable<typeof Paragraph.config.parseMarkdown>
const base = Paragraph.config.parseMarkdown as ParagraphParser

export const imageParagraph = Paragraph.extend({
  parseMarkdown: (function (token, helpers) {
    const tokens = token.tokens ?? []
    if (tokens.length === 1 && tokens[0]?.type === 'image') {
      return helpers.createNode('paragraph', undefined, helpers.parseInline(tokens))
    }
    return base.call(this, token, helpers)
  }) as ParagraphParser
})
