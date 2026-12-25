import { createGlobalState } from '@vueuse/core'

export interface MediaItem {
  // Path below the public folder: `uploads/2026/08/photo.jpg`
  path: string
  // Address on the site: `/uploads/2026/08/photo.jpg`
  url: string
  name: string
  sha: string
  size: number
  type: string
  kind: MediaKind
  // Address of a narrow version of an image, if one lies next to it.
  thumb?: string
  // `2026-08`, empty for files outside uploads/
  month: string
}

export interface MediaUsage {
  // File in the content folder in which the image occurs
  file: string
  title: string
}

// How often at most the list is fetched again when an image is not in it.
const RELOAD_PAUSE_MS = 5000

/**
 * The media library: all images in the public folder of the project, read and
 * written via the GitHub API. One shared state for page, picker and editor, so
 * that an uploaded image is there everywhere at once.
 */
export const useMediaStore = createGlobalState(() => {
  const { config, configured, signedIn, target, client } = useEditorSession()
  const { t } = useNuxtApp().$i18n
  const language = useInterfaceLanguage()
  const blogText = useBlogText()

  const publicDir = config.publicPath.replace(/\/+$/, '')
  const contentDir = config.contentPath.replace(/\/+$/, '')

  const items = ref<MediaItem[]>([])
  const loaded = ref(false)
  const loading = ref(false)
  const available = computed(() => configured.value && signedIn.value)

  // The smaller versions of an image (`photo.480.avif`), by the path of the
  // image without its extension. They are not listed, but they go with it.
  let steps = new Map<string, Array<{ path: string, sha: string }>>()
  const withoutExtension = (path: string) => path.replace(/\.[a-z0-9]+$/i, '')

  let pending: Promise<void> | undefined
  let lastLoad = 0

  /** Fetches the list. Simultaneous calls share one request. */
  function load(force = false): Promise<void> {
    if (!available.value) return Promise.resolve()
    if (loaded.value && !force) return Promise.resolve()
    pending ??= (async () => {
      loading.value = true
      try {
        const entries = await client().listTree(target.value, publicDir)
        const found = new Map<string, Array<{ path: string, sha: string }>>()
        for (const entry of entries) {
          const path = entry.path.slice(publicDir.length + 1)
          if (!isMediaStep(path)) continue
          const base = withoutExtension(withoutExtension(path))
          found.set(base, [...(found.get(base) ?? []), { path, sha: entry.sha }])
        }
        steps = found
        const narrowest = `.${MEDIA_STEPS[0]}.avif`

        items.value = entries
          .flatMap((entry) => {
            const path = entry.path.slice(publicDir.length + 1)
            const name = path.split('/').pop() ?? path
            const kind = mediaKind(name)
            if (!kind || isMediaStep(path)) return []
            // Only an image has smaller versions; a document of the same name does not borrow them.
            const thumb = kind === 'image' ? found.get(withoutExtension(path))?.find(step => step.path.endsWith(narrowest)) : undefined
            return [{ path, url: `/${path}`, name, sha: entry.sha, size: entry.size, type: mediaType(name), kind, thumb: thumb && `/${thumb.path}`, month: mediaMonth(path) }]
          })
          // Newest months first, files outside uploads/ at the end.
          .sort((a, b) => b.month.localeCompare(a.month) || a.name.localeCompare(b.name, language.value))
        loaded.value = true
        lastLoad = Date.now()
      } finally {
        loading.value = false
        pending = undefined
      }
    })()
    return pending
  }

  // Images that the site does not serve (yet) come from the repository.
  // The addresses stay valid for the duration of the session.
  const objectUrls = new Map<string, Promise<string>>()

  function objectUrl(item: MediaItem): Promise<string> {
    let url = objectUrls.get(item.sha)
    if (!url) {
      url = client().getBlob(target.value, item.sha, item.type).then(blob => URL.createObjectURL(blob))
      // A failed request is not to block the next attempt.
      url.catch(() => objectUrls.delete(item.sha))
      objectUrls.set(item.sha, url)
    }
    return url
  }

  /**
   * Replacement address for an image that does not load under its address, for
   * instance because it was only just uploaded and the site is not rebuilt yet.
   */
  async function resolveUrl(url: string): Promise<string | undefined> {
    if (!available.value) return undefined
    const pathname = decodeURI(url.split(/[?#]/)[0] ?? '')
    await load()
    let item = items.value.find(entry => entry.url === pathname)
    if (!item && Date.now() - lastLoad > RELOAD_PAUSE_MS) {
      await load(true)
      item = items.value.find(entry => entry.url === pathname)
    }
    return item ? await objectUrl(item) : undefined
  }

  /**
   * Uploads files, one after the other: each is a commit of its own, an
   * image together with its narrower versions. An image becomes an AVIF of
   * its own size; `keepOriginal` stores the file itself as it is.
   */
  async function upload(files: File[], options: { keepOriginal: boolean }, onProgress?: (done: number, total: number) => void): Promise<MediaItem[]> {
    await load()
    const api = client()
    const dir = uploadDir(new Date())
    const added: MediaItem[] = []

    for (const [index, file] of files.entries()) {
      onProgress?.(index, files.length)
      const kind = uploadKind(file)
      if (!kind) throw new Error(t('editor.media.errors.format', { name: file.name }))

      // Only images are converted; a document or an audio file stays as it is.
      const prepared = kind === 'image'
        ? await prepareImage(file, { convert: t('editor.media.errors.convert') }, options)
        : { blob: file as Blob, type: mediaType(file.name), steps: [] }
      const maxBytes = kind === 'audio' ? MEDIA_MAX_AUDIO_BYTES : MEDIA_MAX_ORIGINAL_BYTES
      if (prepared.blob.size > maxBytes) {
        throw new Error(t('editor.media.errors.tooLarge', {
          name: file.name,
          size: formatBytes(prepared.blob.size, language.value),
          max: formatBytes(maxBytes, language.value)
        }))
      }

      const name = freeMediaName(
        mediaBaseName(file.name),
        kind === 'image' ? extensionForType(prepared.type) : fileExtension(file.name),
        candidate => items.value.some(item => item.path === `${dir}/${candidate}`)
      )
      const path = `${dir}/${name}`
      const message = blogText(kind === 'image' ? 'editor.commit.imageUploaded' : 'editor.commit.fileUploaded', { name })
      let sha: string
      if (prepared.steps.length) {
        // The image and its narrower versions arrive together or not at all.
        const base = withoutExtension(path)
        const versions = prepared.steps.map(step => ({ path: `${base}.${step.width}.avif`, blob: step.blob }))
        const shas = await api.commitFiles(target.value, await Promise.all([{ path, blob: prepared.blob }, ...versions].map(async entry => ({
          path: `${publicDir}/${entry.path}`,
          text: await blobToBase64(entry.blob),
          encoding: 'base64' as const
        }))), message)
        sha = shas.get(`${publicDir}/${path}`) ?? ''
        steps.set(base, versions.map(version => ({ path: version.path, sha: shas.get(`${publicDir}/${version.path}`) ?? '' })))
      } else {
        sha = await api.putBase64(target.value, `${publicDir}/${path}`, await blobToBase64(prepared.blob), message)
      }

      const item: MediaItem = { path, url: `/${path}`, name, sha, size: prepared.blob.size, type: prepared.type, kind, month: mediaMonth(path) }
      // The image is visible at once, without fetching it from the repository again.
      objectUrls.set(sha, Promise.resolve(URL.createObjectURL(prepared.blob)))
      items.value = [item, ...items.value]
      added.push(item)
    }
    onProgress?.(files.length, files.length)
    return added
  }

  /** The smaller versions that go with an image. A document of the same name has none. */
  function stepsOf(item: MediaItem): Array<{ path: string, sha: string }> {
    return item.kind === 'image' ? steps.get(withoutExtension(item.path)) ?? [] : []
  }

  /**
   * The files that go when the given items are removed: the items themselves
   * and the smaller versions of the images among them, unless another image
   * of the same name (`photo.jpg` next to `photo.png`) still needs those.
   */
  function filesToRemove(removed: MediaItem[]): Array<{ path: string, sha: string }> {
    const gone = new Set(removed.map(item => item.path))
    const files = new Map<string, string>()
    for (const item of removed) {
      files.set(item.path, item.sha)
      const base = withoutExtension(item.path)
      const needed = items.value.some(other => other.kind === 'image' && !gone.has(other.path) && withoutExtension(other.path) === base)
      if (!needed) for (const step of stepsOf(item)) files.set(step.path, step.sha)
    }
    return [...files].map(([path, sha]) => ({ path: `${publicDir}/${path}`, sha }))
  }

  /** Takes removed files out of the list and out of the smaller versions. */
  function forget(files: Array<{ path: string }>) {
    const gone = new Set(files.map(file => file.path.slice(publicDir.length + 1)))
    items.value = items.value.filter(entry => !gone.has(entry.path))
    for (const [base, versions] of steps) {
      const rest = versions.filter(step => !gone.has(step.path))
      if (rest.length) steps.set(base, rest)
      else steps.delete(base)
    }
  }

  /** Removes a file and, with an image, its smaller versions: one commit. */
  async function remove(item: MediaItem): Promise<void> {
    const message = blogText(item.kind === 'image' ? 'editor.commit.imageDeleted' : 'editor.commit.fileDeleted', { name: item.name })
    const files = filesToRemove([item])
    await client().removeFiles(target.value, files, message)
    forget(files)
  }

  /** Where the image occurs: posts, pages, sidebar and settings. */
  // Where is the address of the image? All text files of the content folder
  // are searched (Markdown and YAML), not just the known subfolders: a
  // collection added later is thus included by itself.
  async function contentTexts(): Promise<Array<{ file: string, name: string, text: string }>> {
    const api = client()
    const tree = await api.listTree(target.value, contentDir)
    const dirs = new Set<string>()
    for (const entry of tree) {
      if (!/\.(md|ya?ml)$/i.test(entry.path)) continue
      dirs.add(entry.path.slice(0, entry.path.lastIndexOf('/')))
    }

    const texts: Array<{ file: string, name: string, text: string }> = []
    await Promise.all([...dirs].map(async (dir) => {
      for (const file of await api.listFiles(target.value, dir)) {
        if (!/\.(md|ya?ml)$/i.test(file.name)) continue
        texts.push({ file: `${dir}/${file.name}`.slice(contentDir.length + 1), name: file.name, text: file.text })
      }
    }))
    return texts
  }

  /** How a text can refer to the file: its own address or that of one of its smaller versions. */
  function addressesOf(item: MediaItem): string[] {
    return [item.url, ...stepsOf(item).map(step => `/${step.path}`)].flatMap(mediaAddresses)
  }

  async function usage(item: MediaItem): Promise<MediaUsage[]> {
    const addresses = addressesOf(item)
    return (await contentTexts())
      .filter(file => isMentioned(addresses, [plainAddressText(file.text)]))
      .map(file => ({ file: file.file, title: /^title:\s*["']?(.+?)["']?\s*$/m.exec(file.text)?.[1] ?? file.name }))
      .sort((x, y) => x.file.localeCompare(y.file))
  }

  /**
   * Files that no text of the content folder refers to: at most `limit`, in
   * the order of the list, and whether there are more. Only the uploads are
   * looked at: a file elsewhere in the public folder can belong to the theme,
   * which no text mentions. `skip` holds the paths already seen and kept.
   */
  async function findUnused(limit: number, skip: Set<string>): Promise<{ unused: MediaItem[], more: boolean }> {
    await load(true)
    const texts = (await contentTexts()).map(file => file.text)
    const candidates = items.value.filter(item => item.month && !skip.has(item.path))
    return unusedMedia(candidates, addressesOf, texts, limit)
  }

  /**
   * Removes the given files with their smaller versions in one commit. The
   * texts are read once more before: what a text refers to by now stays, and
   * comes back as `kept`.
   */
  async function removeUnused(list: MediaItem[]): Promise<{ removed: MediaItem[], kept: MediaItem[] }> {
    const texts = (await contentTexts()).map(file => plainAddressText(file.text))
    const kept = list.filter(item => isMentioned(addressesOf(item), texts))
    const removed = list.filter(item => !kept.includes(item))
    if (!removed.length) return { removed, kept }

    const files = filesToRemove(removed)
    await client().removeFiles(target.value, files, blogText('editor.commit.mediaCleaned', { count: removed.length }))
    forget(files)
    return { removed, kept }
  }

  return { items, loaded, loading, available, load, upload, remove, usage, findUnused, removeUnused, resolveUrl, objectUrl }
})
