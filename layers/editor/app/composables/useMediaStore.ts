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
        items.value = entries
          .map((entry) => {
            const path = entry.path.slice(publicDir.length + 1)
            const name = path.split('/').pop() ?? path
            return { path, url: `/${path}`, name, sha: entry.sha, size: entry.size, type: imageType(name), month: mediaMonth(path) }
          })
          .filter(item => item.type)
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

  /** Uploads images, one after the other: each is a commit of its own. */
  async function upload(files: File[], onProgress?: (done: number, total: number) => void): Promise<MediaItem[]> {
    await load()
    const api = client()
    const dir = uploadDir(new Date())
    const added: MediaItem[] = []

    for (const [index, file] of files.entries()) {
      onProgress?.(index, files.length)
      if (!extensionForType(file.type)) throw new Error(t('editor.media.errors.format', { name: file.name }))

      const prepared = await prepareImage(file, { convert: t('editor.media.errors.convert') })
      if (prepared.blob.size > MEDIA_MAX_BYTES) {
        throw new Error(t('editor.media.errors.tooLarge', {
          name: file.name,
          size: formatBytes(prepared.blob.size, language.value),
          max: formatBytes(MEDIA_MAX_BYTES, language.value)
        }))
      }

      const name = freeMediaName(
        mediaBaseName(file.name),
        extensionForType(prepared.type),
        candidate => items.value.some(item => item.path === `${dir}/${candidate}`)
      )
      const path = `${dir}/${name}`
      const sha = await api.putBase64(target.value, `${publicDir}/${path}`, await blobToBase64(prepared.blob), blogText('editor.commit.imageUploaded', { name }))

      const item: MediaItem = { path, url: `/${path}`, name, sha, size: prepared.blob.size, type: prepared.type, month: mediaMonth(path) }
      // The image is visible at once, without fetching it from the repository again.
      objectUrls.set(sha, Promise.resolve(URL.createObjectURL(prepared.blob)))
      items.value = [item, ...items.value]
      added.push(item)
    }
    onProgress?.(files.length, files.length)
    return added
  }

  async function remove(item: MediaItem): Promise<void> {
    await client().deleteFile(target.value, `${publicDir}/${item.path}`, blogText('editor.commit.imageDeleted', { name: item.name }), item.sha)
    items.value = items.value.filter(entry => entry.path !== item.path)
  }

  /** Where the image occurs: posts, pages, sidebar and settings. */
  // Where is the address of the image? All text files of the content folder
  // are searched (Markdown and YAML), not just the known subfolders: a
  // collection added later is thus included by itself.
  async function usage(item: MediaItem): Promise<MediaUsage[]> {
    const api = client()
    const tree = await api.listTree(target.value, contentDir)
    const dirs = new Set<string>()
    for (const entry of tree) {
      if (!/\.(md|ya?ml)$/i.test(entry.path)) continue
      dirs.add(entry.path.slice(0, entry.path.lastIndexOf('/')))
    }

    const found: MediaUsage[] = []
    await Promise.all([...dirs].map(async (dir) => {
      for (const file of await api.listFiles(target.value, dir)) {
        if (!/\.(md|ya?ml)$/i.test(file.name) || !file.text.includes(item.url)) continue
        const title = /^title:\s*["']?(.+?)["']?\s*$/m.exec(file.text)?.[1]
        const path = `${dir}/${file.name}`.slice(contentDir.length + 1)
        found.push({ file: path, title: title ?? file.name })
      }
    }))
    return found.sort((x, y) => x.file.localeCompare(y.file))
  }

  return { items, loaded, loading, available, load, upload, remove, usage, resolveUrl, objectUrl }
})
