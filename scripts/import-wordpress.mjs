// Imports a WordPress blog into a site under sites/.
//
//   node scripts/site.mjs import <site> <export.xml> [--uploads <folder>] [--keep-originals] [--dry-run]
//
// <export.xml> is the file WordPress writes under "Tools → Export → All
// content" (WXR). <folder> is a copy of `wp-content/uploads` of the old blog.
//
// What is written, all below sites/<site>:
//
// - content/posts/YYYY-MM-DD-slug.md and content/pages/slug.md, the text as
//   Markdown. A post keeps its number, so its address stays `/<id>/<slug>/`.
//   Drafts, private and scheduled entries become drafts.
// - content/categories.yml: the categories with their tree; what the file
//   already holds stays.
// - public/uploads/<year>/<month>/: every file of the media library. JPEG,
//   PNG and WebP are converted to AVIF and get the narrower versions the
//   pages load (`photo.480.avif`, …), as an upload in the administration
//   does. `--keep-originals` leaves the files in their own format and only
//   adds the narrower versions. Everything else is copied as it is.
// - .data/import-report.txt: what was skipped, missing or left as it was.
//
// Nothing that exists is overwritten: a second run skips the posts, pages
// and files of the first, so an interrupted run can simply be started again.
// `--dry-run` writes nothing and only prints the summary.
//
// Not taken over: comments, users, menus, widgets and the settings of the
// theme. Shortcodes of plugins stay in the text as they are, except
// `[caption]` and `[gallery]`.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join } from 'node:path'
import { decodeHTML } from 'entities'
import { XMLParser } from 'fast-xml-parser'
import { fromParse5 } from 'hast-util-from-parse5'
import { toMdast } from 'hast-util-to-mdast'
import { toString as hastText } from 'hast-util-to-string'
import { gfmToMarkdown } from 'mdast-util-gfm'
import { toMarkdown } from 'mdast-util-to-markdown'
import { parse as parseHtml } from 'parse5'
import sharp from 'sharp'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'

// The same values as the upload of the administration uses
// (`layers/editor/shared/utils/mediaFile.ts`, `app/utils/imagePrepare.ts`).
const MEDIA_STEPS = [480, 960, 1600]
const AVIF_QUALITY = 60
const CONVERTIBLE = /\.(jpe?g|png|webp)$/i

// --- Arguments ---------------------------------------------------------------

const argv = process.argv.slice(2)
const flags = new Set(argv.filter(arg => arg.startsWith('--')))
const valueOf = (flag) => {
  const index = argv.indexOf(flag)
  return index === -1 ? undefined : argv[index + 1]
}
const uploadsDir = valueOf('--uploads')
const positional = argv.filter((arg, index) => !arg.startsWith('--') && argv[index - 1] !== '--uploads')
const [site, exportFile] = positional
const keepOriginals = flags.has('--keep-originals')
const dryRun = flags.has('--dry-run')

function fail(message) {
  console.error(message)
  process.exit(1)
}

if (!site || !exportFile) fail('Usage: node scripts/site.mjs import <site> <export.xml> [--uploads <folder>] [--keep-originals] [--dry-run]')
const siteDir = join('sites', site)
if (!existsSync(join(siteDir, 'nuxt.config.ts'))) fail(`No site under ${siteDir}.`)
if (!existsSync(exportFile)) fail(`No export file at ${exportFile}.`)
if (uploadsDir && !existsSync(uploadsDir)) fail(`No folder at ${uploadsDir}.`)

// --- Reading the export ------------------------------------------------------

const LISTS = new Set(['item', 'category', 'wp:postmeta', 'wp:category', 'wp:tag'])
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  textNodeName: '#text',
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  isArray: name => LISTS.has(name)
})

/** Text of an element, whether it came with attributes or without. */
function text(value) {
  if (value === undefined || value === null) return ''
  if (typeof value === 'object') return String(value['#text'] ?? '')
  return String(value)
}

const channel = parser.parse(readFileSync(exportFile, 'utf8'))?.rss?.channel
if (!channel) fail('The file is not a WordPress export: it has no <rss><channel>.')

const items = (channel.item ?? []).map((item) => {
  const meta = new Map()
  for (const entry of item['wp:postmeta'] ?? []) meta.set(text(entry['wp:meta_key']), text(entry['wp:meta_value']))
  return {
    id: text(item['wp:post_id']).trim(),
    type: text(item['wp:post_type']).trim(),
    status: text(item['wp:status']).trim(),
    title: text(item.title),
    link: text(item.link).trim(),
    name: text(item['wp:post_name']).trim(),
    date: text(item['wp:post_date']).trim(),
    parent: text(item['wp:post_parent']).trim(),
    order: Number(text(item['wp:menu_order'])) || 0,
    sticky: text(item['wp:is_sticky']).trim() === '1',
    content: text(item['content:encoded']),
    excerpt: text(item['excerpt:encoded']),
    attachmentUrl: text(item['wp:attachment_url']).trim(),
    terms: (item.category ?? []).map(term => ({ kind: term['@domain'], slug: term['@nicename'], name: text(term).trim() })),
    meta
  }
})

const byId = new Map(items.map(item => [item.id, item]))
// Stored path of an upload by the number of its entry, filled below.
const pathById = new Map()

// Addresses of the old blog: with and without `www`, whatever the export names.
const siteHosts = new Set()
for (const address of [text(channel['wp:base_site_url']), text(channel['wp:base_blog_url']), text(channel.link)]) {
  try {
    const host = new URL(address.trim()).host
    siteHosts.add(host.replace(/^www\./, ''))
  }
  catch {
    // An export without that address.
  }
}
const isOwnHost = host => siteHosts.has(host.replace(/^www\./, ''))
const oldBase = `https://${[...siteHosts][0] ?? 'localhost'}/`

const PUBLISHED = new Set(['publish'])
const DRAFT = new Set(['draft', 'private', 'pending', 'future'])

const report = []
const note = line => report.push(line)

// --- Addresses ---------------------------------------------------------------

const UMLAUTS = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

/** Lower case, ASCII, hyphens: the form of file names and addresses (`termSlug`). */
function cleanSlug(raw) {
  let slug = raw
  try {
    slug = decodeURIComponent(raw)
  }
  catch {
    // Not percent-encoded after all.
  }
  return slug
    .toLowerCase()
    .replace(/[äöüß]/g, char => UMLAUTS[char])
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const entries = items.filter(item => (item.type === 'post' || item.type === 'page') && (PUBLISHED.has(item.status) || DRAFT.has(item.status)))

const slugOf = new Map()
for (const item of entries) slugOf.set(item.id, cleanSlug(item.name) || cleanSlug(decodeHTML(item.title)) || `${item.type}-${item.id}`)

const newPath = item => item.type === 'page' ? `/${slugOf.get(item.id)}/` : `/${item.id}/${slugOf.get(item.id)}/`

/** `/2014/05/My-Post/` → `2014/05/my-post`: how an old address is looked up. */
function pathKey(pathname) {
  let path = pathname
  try {
    path = decodeURIComponent(pathname)
  }
  catch {
    // Kept as it is.
  }
  return path.replace(/^\/+|\/+$/g, '').toLowerCase()
}

// Old address of every published post and page, taken from the export itself:
// the importer does not have to know the permalink scheme of the blog.
const pathOf = new Map()
for (const item of entries) {
  if (!PUBLISHED.has(item.status) || !item.link) continue
  try {
    const url = new URL(item.link)
    const key = pathKey(url.pathname)
    if (key && !url.search) pathOf.set(key, newPath(item))
  }
  catch {
    // An entry without a usable address.
  }
}

const categoryNames = new Map()
const tagNames = new Map()
const categoryTree = []
for (const category of channel['wp:category'] ?? []) {
  const slug = text(category['wp:category_nicename']).trim()
  const name = decodeHTML(text(category['wp:cat_name'])).trim()
  if (!slug || !name) continue
  categoryNames.set(slug, name)
  categoryTree.push({ slug, name, parent: text(category['wp:category_parent']).trim() })
}
for (const tag of channel['wp:tag'] ?? []) {
  const slug = text(tag['wp:tag_slug']).trim()
  const name = decodeHTML(text(tag['wp:tag_name'])).trim()
  if (slug && name) tagNames.set(slug, name)
}
for (const item of entries) {
  for (const term of item.terms) {
    if (term.kind === 'category' && term.slug && !categoryNames.has(term.slug)) categoryNames.set(term.slug, decodeHTML(term.name))
    if (term.kind === 'post_tag' && term.slug && !tagNames.has(term.slug)) tagNames.set(term.slug, decodeHTML(term.name))
  }
}

// --- Media library -----------------------------------------------------------

/** `2014/05/photo.jpg` from the address or the stored path of an upload; nothing for a path that leaves the folder. */
function uploadPath(raw) {
  let path = raw.replace(/\\/g, '/')
  const marker = /\/(?:wp-content\/uploads|wp-content\/blogs\.dir\/\d+\/files|files)\//.exec(path)
  if (marker) path = path.slice(marker.index + marker[0].length)
  path = path.replace(/^\/+/, '')
  if (!path || path.split('/').some(part => part === '..' || part === '.' || !part)) return undefined
  return path
}

const attachments = items.filter(item => item.type === 'attachment')
// Stored path of every upload → its entry.
const originals = new Map()
for (const item of attachments) {
  const path = uploadPath(item.meta.get('_wp_attached_file') || '') ?? (item.attachmentUrl ? uploadPathOfUrl(item.attachmentUrl) : undefined)
  if (path && !originals.has(path)) {
    originals.set(path, item)
    pathById.set(item.id, path)
  }
}

function uploadPathOfUrl(address) {
  try {
    const url = new URL(address, oldBase)
    if (!/\/(?:wp-content\/uploads|wp-content\/blogs\.dir\/\d+\/files|files)\//.test(url.pathname)) return undefined
    return uploadPath(decodeURIComponent(url.pathname))
  }
  catch {
    return undefined
  }
}

const listings = new Map()
function filesIn(folder) {
  if (!listings.has(folder)) {
    let names = []
    try {
      names = readdirSync(folder)
    }
    catch {
      // The folder is not part of the copy.
    }
    listings.set(folder, names)
  }
  return listings.get(folder)
}

/**
 * The file an upload is read from. WordPress keeps scaled copies next to an
 * original (`photo-300x200.jpg`); if only those are left, the widest stands in.
 */
function sourceOf(path) {
  if (!uploadsDir) return undefined
  const file = join(uploadsDir, ...path.split('/'))
  if (existsSync(file)) return { file, scaled: false }
  const folder = dirname(file)
  const match = /^(.*)\.([a-z0-9]+)$/i.exec(path.split('/').pop())
  if (!match) return undefined
  const copies = filesIn(folder)
    .map((name) => {
      const size = new RegExp(`^${match[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d+)x(\\d+)\\.${match[2]}$`, 'i').exec(name)
      return size ? { name, width: Number(size[1]) } : undefined
    })
    .filter(Boolean)
    .sort((a, b) => b.width - a.width)
  return copies.length ? { file: join(folder, copies[0].name), scaled: true } : undefined
}

// One job per file of the media library: where it is read from and where it goes.
const jobs = new Map()
const taken = new Set()
const missingMedia = new Set()

function plan(path, item) {
  if (jobs.has(path)) return jobs.get(path)
  const source = sourceOf(path)
  if (!source) {
    missingMedia.add(path)
    jobs.set(path, undefined)
    return undefined
  }
  const parts = path.split('/')
  const fileName = parts.pop()
  const dated = /^\d{4}$/.test(parts[0] ?? '') && /^\d{2}$/.test(parts[1] ?? '')
  const date = /^(\d{4})-(\d{2})/.exec(item?.date ?? '')
  const folder = dated ? `${parts[0]}/${parts[1]}` : date ? `${date[1]}/${date[2]}` : 'imported'
  const extension = /\.([a-z0-9]+)$/i.exec(fileName)?.[1].toLowerCase() ?? ''
  const convert = CONVERTIBLE.test(fileName)
  const targetExtension = convert && !keepOriginals ? 'avif' : extension
  const base = cleanSlug(fileName.replace(/\.[a-z0-9]+$/i, '')).slice(0, 80) || 'file'
  let name = targetExtension ? `${base}.${targetExtension}` : base
  for (let count = 2; taken.has(`${folder}/${name}`); count++) name = targetExtension ? `${base}-${count}.${targetExtension}` : `${base}-${count}`
  taken.add(`${folder}/${name}`)
  const job = { path, source: source.file, scaled: source.scaled, target: `${folder}/${name}`, convert, fallback: `${folder}/${name.replace(/\.avif$/, `.${extension}`)}` }
  jobs.set(path, job)
  return job
}

// Sorted, so that the same file gets the same name in every run.
for (const path of [...originals.keys()].sort()) plan(path, originals.get(path))

const publicUploads = join(siteDir, 'public', 'uploads')
const fileOfTarget = target => join(publicUploads, ...target.split('/'))
const stepTarget = (target, width) => target.replace(/\.[a-z0-9]+$/i, `.${width}.avif`)

const mediaCount = { converted: 0, copied: 0, existing: 0, failed: 0, steps: 0 }

async function writeMedia(job) {
  if (job.done) return
  job.done = true
  const target = fileOfTarget(job.target)
  if (existsSync(target) || existsSync(fileOfTarget(job.fallback))) {
    // Written by an earlier run; a file that could not be converted then lies there in its own format.
    if (!existsSync(target)) job.target = job.fallback
    mediaCount.existing++
    return
  }
  mkdirSync(dirname(target), { recursive: true })
  if (!job.convert) {
    copyFileSync(job.source, target)
    mediaCount.copied++
    return
  }
  try {
    const meta = await sharp(job.source).metadata()
    // An animation has several pages: it stays what it is.
    if ((meta.pages ?? 1) > 1) throw new Error('animated')
    // Photos are rotated the way their EXIF data demands; from 5 on that swaps the sides.
    const width = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width
    const encode = step => sharp(job.source).rotate().resize(step ? { width: step } : undefined).avif({ quality: AVIF_QUALITY, effort: 4 })
    for (const step of MEDIA_STEPS) {
      if (step >= width) continue
      await encode(step).toFile(fileOfTarget(stepTarget(job.target, step)))
      mediaCount.steps++
    }
    if (keepOriginals) copyFileSync(job.source, target)
    else await encode().toFile(target)
    mediaCount.converted++
  }
  catch (error) {
    // What cannot be converted is kept in its own format rather than lost.
    job.target = job.fallback
    copyFileSync(job.source, fileOfTarget(job.target))
    mediaCount.failed++
    if (error.message !== 'animated') note(`NOT CONVERTED ${job.path}: ${error.message}`)
  }
}

async function writeAllMedia() {
  const queue = [...jobs.values()].filter(Boolean)
  if (!queue.length) return
  console.log(`Media library: ${queue.length} files …`)
  let done = 0
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      await writeMedia(job)
      if (++done % 100 === 0) console.log(`  ${done} files`)
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism())) }, worker))
}

const unknownMedia = new Set()

/** New address of an uploaded file; `null` if the address is none or the file is not there. */
function mediaUrl(address) {
  let url
  try {
    url = new URL(address, oldBase)
  }
  catch {
    return null
  }
  if (!isOwnHost(url.host)) return null
  const path = uploadPathOfUrl(url.href)
  if (!path) return null
  // A scaled copy (`photo-300x200.jpg`, `photo-scaled.jpg`) leads back to its original.
  const candidates = [path, path.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, '$1'), path.replace(/-scaled(\.[a-z0-9]+)$/i, '$1')]
  const known = candidates.find(candidate => originals.has(candidate))
  // A file that lies in the folder without an entry in the media library is taken along.
  const job = plan(known ?? path, originals.get(known ?? path))
  if (!job) {
    unknownMedia.add(path)
    return null
  }
  return `/uploads/${job.target.split('/').map(encodeURIComponent).join('/')}`
}

/** Links into the old blog become addresses of the new site. */
function internalUrl(address) {
  let url
  try {
    url = new URL(address, oldBase)
  }
  catch {
    return null
  }
  if (!isOwnHost(url.host)) return null
  const id = url.searchParams.get('p') ?? url.searchParams.get('page_id')
  if (id && slugOf.has(id) && PUBLISHED.has(byId.get(id).status)) return newPath(byId.get(id))
  if (url.search) return null
  const key = pathKey(url.pathname)
  if (!key) return `/${url.hash}`
  if (pathOf.has(key)) return `${pathOf.get(key)}${url.hash}`
  const segments = key.split('/')
  const last = segments.at(-1)
  if (segments[0] === 'tag' && tagNames.has(last)) return `/tag/${cleanSlug(tagNames.get(last))}/`
  if (segments[0] === 'category' && categoryNames.has(last)) return `/category/${cleanSlug(categoryNames.get(last))}/`
  return null
}

const rewrite = address => mediaUrl(address) ?? internalUrl(address) ?? address

// --- Text: WordPress HTML to Markdown ---------------------------------------

const MORE = 'IMPORTMOREMARKER'
const BLOCK = /^<\/?(?:div|p|ul|ol|li|h[1-6]|blockquote|table|thead|tbody|tr|td|th|hr|figure|figcaption|pre|section|center|iframe|script|style)\b/i

const escapeAttr = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function attachmentImage(id) {
  const item = byId.get(id)
  const path = pathById.get(id)
  if (!path || !/\.(jpe?g|png|gif|webp|avif)$/i.test(path)) return ''
  const alt = item.meta.get('_wp_attachment_image_alt') || item.excerpt || item.title || ''
  return `<p><img src="${escapeAttr(`${oldBase}wp-content/uploads/${path}`)}" alt="${escapeAttr(alt)}"></p>`
}

function gallery(attributes, postId) {
  const ids = /\bids=["']?([\d,\s]+)/.exec(attributes)?.[1].split(',').map(id => id.trim()).filter(Boolean)
    ?? attachments.filter(item => item.parent === postId).sort((a, b) => a.order - b.order || Number(a.id) - Number(b.id)).map(item => item.id)
  return `\n\n${ids.map(attachmentImage).filter(Boolean).join('\n\n')}\n\n`
}

/** The address a visitor would open for an embedded player. */
function embedLink(src) {
  const address = decodeHTML(src).replace(/^\/\//, 'https://')
  let url
  try {
    url = new URL(address)
  }
  catch {
    return address
  }
  const youtube = /^\/embed\/([\w-]{6,})/.exec(url.pathname)
  if (/youtube(-nocookie)?\.com$/.test(url.host) && youtube) {
    return youtube[1] === 'videoseries' && url.searchParams.get('list')
      ? `https://www.youtube.com/playlist?list=${url.searchParams.get('list')}`
      : `https://www.youtube.com/watch?v=${youtube[1]}`
  }
  const vimeo = /^\/video\/(\d+)/.exec(url.pathname)
  if (url.host === 'player.vimeo.com' && vimeo) return `https://vimeo.com/${vimeo[1]}`
  return address
}

/** What WordPress does when it shows a text: shortcodes and paragraphs. */
function prepare(content, postId) {
  let html = content.replace(/\r\n?/g, '\n').replace(/[\u2028\u2029]/g, '\n')

  html = html
    .replace(/<!--\s*more[^>]*-->/gi, `\n\n${MORE}\n\n`)
    .replace(/<!--\s*nextpage\s*-->/gi, '\n\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')

  html = html.replace(/\[caption\b([^\]]*)\]([\s\S]*?)\[\/caption\]/gi, (_, attributes, inner) => {
    const image = /(?:<a\b[^>]*>\s*)?<img\b[^>]*>(?:\s*<\/a>)?/i.exec(inner)
    if (!image) return inner
    const caption = (/\bcaption=["']([^"']*)/.exec(attributes)?.[1] ?? inner.replace(image[0], '')).trim()
    return `\n\n<p>${image[0]}${caption ? `<br><em>${caption}</em>` : ''}</p>\n\n`
  })
  html = html.replace(/\[gallery\b([^\]]*)\]/gi, (_, attributes) => gallery(attributes, postId))
  html = html.replace(/<iframe\b[^>]*\bsrc=["']([^"']+)["'][^>]*>(?:\s*<\/iframe>)?/gi, (_, src) => {
    const link = embedLink(src)
    return `\n\n<p><a href="${escapeAttr(link)}">${escapeAttr(link)}</a></p>\n\n`
  })

  // Paragraphs: a blank line separates them, a single line break stays one.
  return html.split(/\n\s*\n/).map((chunk) => {
    const part = chunk.trim()
    if (!part) return ''
    if (part === MORE) return `<p>${MORE}</p>`
    if (BLOCK.test(part)) return part
    return `<p>${part.replace(/\n/g, '<br>\n')}</p>`
  }).join('\n\n')
}

const isElement = (node, name) => node.type === 'element' && (!name || node.tagName === name)

/** Rewrites addresses and removes what Markdown cannot carry. */
function tidy(node) {
  if (!node.children) return
  node.children = node.children.flatMap((child) => {
    if (!isElement(child)) return [child]
    tidy(child)
    const properties = child.properties ?? {}
    if (child.tagName === 'img') {
      if (typeof properties.src !== 'string' || !properties.src) return []
      child.properties = { src: rewrite(properties.src), alt: typeof properties.alt === 'string' ? properties.alt : '' }
      return [child]
    }
    if (child.tagName === 'a') {
      if (typeof properties.href !== 'string' || !properties.href) return child.children
      const href = rewrite(properties.href)
      // A thumbnail that links to its own full size: the image is enough.
      const only = child.children.filter(inner => !(inner.type === 'text' && !inner.value.trim()))
      if (only.length === 1 && isElement(only[0], 'img') && (only[0].properties.src === href || /\.(jpe?g|png|gif|avif|webp)$/i.test(href))) return only
      child.properties = { href }
      if (!hastText(child).trim() && !only.some(inner => isElement(inner, 'img'))) return []
      return [child]
    }
    // Underline has no Markdown; inline styling, anchors and wrappers go.
    if (['span', 'u', 'font', 'center', 'small', 'section', 'figure'].includes(child.tagName)) return child.children
    if (child.tagName === 'figcaption') return [{ type: 'element', tagName: 'p', properties: {}, children: [{ type: 'element', tagName: 'em', properties: {}, children: child.children }] }]
    return [child]
  })
}

function toMarkdownText(content, postId) {
  const tree = fromParse5(parseHtml(`<body>${prepare(content, postId)}</body>`))
  tidy(tree)
  const markdown = toMarkdown(toMdast(tree), {
    extensions: [gfmToMarkdown()],
    bullet: '-',
    emphasis: '*',
    rule: '-',
    fences: true,
    incrementListMarker: true
  })
  let seen = false
  return markdown
    // Only the first marker separates the excerpt.
    .replace(new RegExp(`^${MORE}$`, 'gm'), () => seen ? '' : (seen = true, '<!--more-->'))
    // A line break at the end of a paragraph does nothing.
    .replace(/\\\n(?=\n)/g, '\n')
    .replace(/\\\n?$/, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim() + '\n'
}

function plainText(content, postId) {
  const tree = fromParse5(parseHtml(`<body>${prepare(content, postId)}</body>`))
  return hastText(tree).replace(MORE, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim()
}

/** One or two sentences for search engines and the slider. */
function describe(item) {
  const manual = decodeHTML(item.excerpt.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
  const summary = manual || plainText(item.content.split(/<!--\s*more/i)[0], item.id) || plainText(item.content, item.id)
  if (summary.length <= 200) return summary
  const cut = summary.slice(0, 200)
  const sentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
  return sentence > 80 ? cut.slice(0, sentence + 1) : `${cut.slice(0, cut.lastIndexOf(' '))} …`
}

// --- Files -------------------------------------------------------------------

const quote = value => JSON.stringify(value)
const flowList = list => `[${list.map(quote).join(', ')}]`

function frontMatter(fields) {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined && value !== '' && !(Array.isArray(value) && !value.length))
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? flowList(value) : typeof value === 'number' || typeof value === 'boolean' ? value : quote(value)}`)
  return `---\n${lines.join('\n')}\n---\n\n`
}

const termNames = (item, kind) => [...new Set(item.terms
  .filter(term => term.kind === kind && term.name && term.slug !== 'uncategorized')
  .map(term => decodeHTML(term.name)))]

const postsDir = join(siteDir, 'content', 'posts')
const pagesDir = join(siteDir, 'content', 'pages')

/** Numbers of the posts the site already has, with their file. */
function existingPostIds() {
  const ids = new Map()
  for (const name of filesIn(postsDir)) {
    if (!name.endsWith('.md')) continue
    const id = /^postId:\s*(\d+)\s*$/m.exec(readFileSync(join(postsDir, name), 'utf8').split(/^---\s*$/m)[1] ?? '')?.[1]
    if (id) ids.set(id, name)
  }
  return ids
}

function write(file, content) {
  if (dryRun) return
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}

const count = { posts: 0, pages: 0, drafts: 0, existing: 0, shortcodes: 0 }
const SHORTCODE = /\[\/?[a-z][a-z0-9_-]*(?:\s[^\]\n]*)?\]/i

function writeEntries() {
  const postIds = existingPostIds()
  const names = new Set()
  const today = new Date().toISOString().slice(0, 10)

  for (const item of entries.filter(entry => entry.type === 'post').sort((a, b) => a.date.localeCompare(b.date) || Number(a.id) - Number(b.id))) {
    const draft = DRAFT.has(item.status)
    // A draft that was never scheduled has no date yet.
    const date = /^\d{4}-\d{2}-\d{2}/.test(item.date) && !item.date.startsWith('0000') ? item.date.slice(0, 10) : today
    let name = `${date}-${slugOf.get(item.id)}`
    if (names.has(name)) name = `${name}-${item.id}`
    names.add(name)
    const file = join(postsDir, `${name}.md`)
    if (existsSync(file) || (postIds.has(item.id) && postIds.get(item.id) !== `${name}.md`)) {
      count.existing++
      if (!existsSync(file)) note(`SKIPPED post ${item.id}: the number is taken by ${postIds.get(item.id)}`)
      continue
    }
    let body
    try {
      body = toMarkdownText(item.content, item.id)
    }
    catch (error) {
      note(`FAILED post ${item.id} ${name}: ${error.message}`)
      continue
    }
    if (!body.trim()) note(`EMPTY text: post ${item.id} ${name}`)
    if (SHORTCODE.test(body)) {
      count.shortcodes++
      note(`SHORTCODE left in the text: post ${item.id} ${name}`)
    }
    const thumbnail = item.meta.get('_thumbnail_id')
    const thumbnailPath = thumbnail ? pathById.get(thumbnail) : undefined
    const image = thumbnailPath ? mediaUrl(`${oldBase}wp-content/uploads/${thumbnailPath}`) : undefined
    write(file, frontMatter({
      postId: Number(item.id),
      title: decodeHTML(item.title).trim() || `(${item.id})`,
      description: describe(item),
      date,
      image: image ?? undefined,
      pinned: item.sticky ? true : undefined,
      draft: draft ? true : undefined,
      categories: termNames(item, 'category'),
      tags: termNames(item, 'post_tag')
    }) + body)
    count.posts++
    if (draft) count.drafts++
  }

  for (const item of entries.filter(entry => entry.type === 'page')) {
    const draft = DRAFT.has(item.status)
    let slug = slugOf.get(item.id)
    if (names.has(`page:${slug}`)) slug = `${slug}-${item.id}`
    names.add(`page:${slug}`)
    const file = join(pagesDir, `${slug}.md`)
    if (existsSync(file)) {
      count.existing++
      continue
    }
    let body
    try {
      body = toMarkdownText(item.content, item.id)
    }
    catch (error) {
      note(`FAILED page ${item.id} ${slug}: ${error.message}`)
      continue
    }
    if (SHORTCODE.test(body)) {
      count.shortcodes++
      note(`SHORTCODE left in the text: page ${item.id} ${slug}`)
    }
    const title = decodeHTML(item.title).trim() || slug
    write(file, frontMatter({ title, description: describe(item) || title, draft: draft ? true : undefined }) + body)
    count.pages++
    if (draft) count.drafts++
  }
}

/** Adds the categories of the old blog to the tree of the site; what is there stays. */
function writeCategories() {
  const file = join(siteDir, 'content', 'categories.yml')
  let current = []
  if (existsSync(file)) {
    try {
      current = parseYaml(readFileSync(file, 'utf8'))?.categories ?? []
    }
    catch {
      note('categories.yml could not be read and was left as it is')
      return 0
    }
  }
  const known = new Set(current.map(entry => cleanSlug(entry.name)))
  const added = []
  for (const category of categoryTree) {
    if (category.slug === 'uncategorized' || known.has(cleanSlug(category.name))) continue
    known.add(cleanSlug(category.name))
    const parent = categoryNames.get(category.parent)
    added.push(parent ? { name: category.name, parent } : { name: category.name })
  }
  if (added.length) {
    write(file, '# Which category belongs to which, in the order they are shown.\n# The administration writes this file (Categories).\n'
      + stringifyYaml({ categories: [...current, ...added] }))
  }
  return added.length
}

// --- Run ---------------------------------------------------------------------

if (!uploadsDir) console.log('No --uploads folder: images and files keep the addresses of the old blog.')

// The files first: whether an image could be converted decides its address.
if (!dryRun) await writeAllMedia()
writeEntries()
// Files the texts refer to that have no entry in the media library were planned while the texts were written.
if (!dryRun) await writeAllMedia()
const categoriesAdded = writeCategories()

const skippedTypes = new Map()
for (const item of items) {
  if (['post', 'page', 'attachment'].includes(item.type)) continue
  skippedTypes.set(item.type, (skippedTypes.get(item.type) ?? 0) + 1)
}
const scaledOnly = [...jobs.values()].filter(job => job?.scaled)

const summary = [
  dryRun ? 'Dry run: nothing was written.' : `Imported into ${siteDir}.`,
  `posts: ${count.posts}, pages: ${count.pages} (of these drafts: ${count.drafts}); already there and skipped: ${count.existing}`,
  `categories added: ${categoriesAdded}`,
  dryRun
    ? `media library: ${[...jobs.values()].filter(Boolean).length} files would be written`
    : `media library: ${mediaCount.converted} images converted with ${mediaCount.steps} narrower versions, ${mediaCount.copied + mediaCount.failed} files copied, ${mediaCount.existing} already there`,
  `files of the media library missing in the uploads folder: ${missingMedia.size}`,
  `originals missing, widest scaled copy used instead: ${scaledOnly.length}`,
  `texts with shortcodes left in them: ${count.shortcodes}`,
  ...[...skippedTypes].map(([type, number]) => `not imported: ${number} × ${type}`)
]
const details = [
  ...report,
  ...scaledOnly.map(job => `SCALED COPY used for ${job.path}`),
  ...[...missingMedia].sort().map(path => `MISSING ${path}`),
  ...[...unknownMedia].filter(path => !missingMedia.has(path)).sort().map(path => `MISSING ${path} (referred to in a text)`)
]
console.log(summary.join('\n'))
if (!dryRun) {
  const reportFile = join(siteDir, '.data', 'import-report.txt')
  write(reportFile, [...summary, '', ...details].join('\n') + '\n')
  console.log(`Details: ${reportFile}`)
}
