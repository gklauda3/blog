import type { Document } from 'yaml'
import { isMap, parseDocument, Scalar } from 'yaml'

// A content file consists of front matter (YAML between two `---` lines) and
// the text. These functions are what posts, pages and sidebar boxes share
// when the editor translates between file and form.

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function splitFile(raw: string): { head: string, body: string } {
  const match = FRONTMATTER.exec(raw)
  if (!match) return { head: '', body: raw }
  return { head: match[1] ?? '', body: raw.slice(match[0].length) }
}

export function asText(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value)
}

export function asList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asText).filter(Boolean) : []
}

/** Fields of the front matter and the text below it, without surrounding blank lines. */
export function readContentFile(raw: string): { data: Record<string, unknown>, markdown: string } {
  const { head, body } = splitFile(raw)
  const parsed: unknown = parseDocument(head).toJS()
  const data = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}
  return { data, markdown: body.replace(/^(?:\r?\n)+/, '').replace(/\s+$/, '') }
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** Changes to the front matter. Every method leaves a field alone that already has the value. */
export interface FrontmatterEditor {
  set: (key: string, value: unknown) => void
  /** Fields that are empty or switched off are not in the file at all. */
  setOptional: (key: string, value: unknown, empty: boolean) => void
  /** Lists are on one line: [one, two] */
  setList: (key: string, value: string[]) => void
  /** A text in quotation marks, for values YAML would otherwise read as something else. */
  setQuoted: (key: string, value: string) => void
}

/**
 * Writes a content file. `existingRaw` is the previous version: its front
 * matter is kept as far as the editor does not know it or has not changed it.
 * That way saving only changes the lines that really changed, and foreign
 * fields are not lost.
 */
export function writeContentFile(existingRaw: string, markdown: string, apply: (fields: FrontmatterEditor) => void): string {
  const { head } = splitFile(existingRaw)
  const doc: Document = parseDocument(head)
  // Empty or unusable front matter: start with an empty list of fields.
  if (!isMap(doc.contents)) doc.contents = doc.createNode({})
  const current = (doc.toJS() ?? {}) as Record<string, unknown>

  const set = (key: string, value: unknown) => {
    if (!same(current[key], value)) doc.set(key, value)
  }

  apply({
    set,
    setOptional(key, value, empty) {
      if (empty) doc.delete(key)
      else set(key, value)
    },
    setList(key, value) {
      if (!same(current[key], value)) doc.set(key, doc.createNode(value, { flow: true }))
    },
    setQuoted(key, value) {
      if (current[key] === value) return
      const scalar = new Scalar(value)
      scalar.type = Scalar.QUOTE_DOUBLE
      doc.set(key, scalar)
    }
  })

  const yaml = doc.toString({ lineWidth: 0, flowCollectionPadding: false }).trimEnd()
  const text = markdown.trim()
  // A file without text (a sidebar box that is front matter only) ends after the fields.
  return text ? `---\n${yaml}\n---\n\n${text}\n` : `---\n${yaml}\n---\n`
}
