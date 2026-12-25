import type { Document } from 'yaml'
import { isMap, parseDocument } from 'yaml'

// Translates between `settings.yml` and the settings form.

export const SETTINGS_FILE = 'settings.yml'

export interface MenuEntry {
  label: string
  to: string
}

export interface ChannelEntry {
  label: string
  // Iconify name: `i-simple-icons-mastodon`
  icon: string
  to: string
}

/** The settings as the form edits them. Optional texts are empty instead of missing. */
export interface SettingsDraft {
  title: string
  url: string
  tagline: string
  headerImage: string
  icon: string
  postsPerPage: number
  footer: string
  menu: MenuEntry[]
  channels: ChannelEntry[]
}

// Default of the schema for `postsPerPage`.
const DEFAULT_POSTS_PER_PAGE = 10

// Scheme and host, nothing behind them: the paths come from the pages.
export const SITE_URL_PATTERN = /^https?:\/\/[^/\s?#]+\/*$/i

export const ICON_NAME_PATTERN = /^i-[a-z0-9]+(?:-[a-z0-9]+)+$/

function asRows(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return []
  return value.filter((row): row is Record<string, unknown> => typeof row === 'object' && row !== null)
}

/** Builds the form state from parsed settings, with the defaults of the schema. */
export function settingsDraftFromData(data: Record<string, unknown>): SettingsDraft {
  return {
    title: asText(data.title),
    url: asText(data.url),
    tagline: asText(data.tagline),
    headerImage: asText(data.headerImage),
    icon: asText(data.icon),
    postsPerPage: Number(data.postsPerPage) || DEFAULT_POSTS_PER_PAGE,
    footer: asText(data.footer),
    menu: asRows(data.menu).map(row => ({ label: asText(row.label), to: asText(row.to) })),
    channels: asRows(data.channels).map(row => ({ label: asText(row.label), icon: asText(row.icon), to: asText(row.to) }))
  }
}

export function settingsDraftFromYaml(raw: string): SettingsDraft {
  const parsed: unknown = parseDocument(raw).toJS()
  return settingsDraftFromData(typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {})
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Writes the settings. `existingRaw` is the previous version of the file:
 * keys the form does not know stay, and so do comments and the layout of
 * everything that has not changed.
 */
export function serializeSettings(draft: SettingsDraft, existingRaw = ''): string {
  const doc: Document = parseDocument(existingRaw)
  // An empty or unusable file: start with an empty list of keys.
  if (!isMap(doc.contents)) doc.contents = doc.createNode({})
  const current = (doc.toJS() ?? {}) as Record<string, unknown>

  const set = (key: string, value: unknown) => {
    if (!same(current[key], value)) doc.set(key, value)
  }
  // Optional texts that are empty are not in the file at all.
  const setOptional = (key: string, value: string) => {
    if (value) set(key, value)
    else doc.delete(key)
  }

  set('title', draft.title)
  setOptional('url', draft.url.trim().replace(/\/+$/, ''))
  setOptional('tagline', draft.tagline)
  setOptional('headerImage', draft.headerImage)
  setOptional('icon', draft.icon)
  set('postsPerPage', draft.postsPerPage)
  // Rows are compared without foreign keys of a row: only a real change
  // rewrites the list.
  if (!same(settingsDraftFromData(current).menu, draft.menu)) doc.set('menu', draft.menu)
  if (!same(settingsDraftFromData(current).channels, draft.channels)) doc.set('channels', draft.channels)
  setOptional('footer', draft.footer)

  return doc.toString({ lineWidth: 0 })
}

export interface SettingsProblem {
  // Path of the field in the form: `title`, `menu.0.label`
  field: string
  kind: 'required' | 'postsPerPage' | 'icon' | 'url'
}

/**
 * The rules of the `settings` collection: the title and every field of a menu
 * entry or channel are required texts, the posts per page a number. On top of
 * the schema the number must be a whole one from 1, an icon must look like
 * an Iconify name and the address of the site like `https://example.org`; anything else would build but break the site.
 */
export function settingsProblems(draft: SettingsDraft): SettingsProblem[] {
  const problems: SettingsProblem[] = []
  const required = (field: string, value: string) => {
    if (!value.trim()) problems.push({ field, kind: 'required' })
  }

  required('title', draft.title)
  if (draft.url.trim() && !SITE_URL_PATTERN.test(draft.url.trim())) problems.push({ field: 'url', kind: 'url' })
  if (!Number.isInteger(draft.postsPerPage) || draft.postsPerPage < 1) problems.push({ field: 'postsPerPage', kind: 'postsPerPage' })
  draft.menu.forEach((entry, index) => {
    required(`menu.${index}.label`, entry.label)
    required(`menu.${index}.to`, entry.to)
  })
  draft.channels.forEach((entry, index) => {
    required(`channels.${index}.label`, entry.label)
    if (!entry.icon.trim()) problems.push({ field: `channels.${index}.icon`, kind: 'required' })
    else if (!ICON_NAME_PATTERN.test(entry.icon)) problems.push({ field: `channels.${index}.icon`, kind: 'icon' })
    required(`channels.${index}.to`, entry.to)
  })
  return problems
}
