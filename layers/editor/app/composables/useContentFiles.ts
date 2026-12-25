/** A file of the content folder together with what saving needs to know about it. */
export interface StoredFile {
  // File name without extension: `2026-08-19-my-post`
  stem: string
  // Version of the file the editor's state is based on. Empty without a repository.
  raw: string
  // Checksum of this version at GitHub: saving replaces only exactly that one.
  sha: string
}

/** A file of the content folder as a list names it: without its content. */
export type FileName = Pick<StoredFile, 'stem' | 'sha'>

/** What `write` needs besides the content: the commit messages and the texts of its own errors. */
export interface FileWriteTexts {
  // Commit message for a new file
  created: string
  // Commit message for a changed file
  changed: string
  // Commit message for removing the file under its old name after a rename
  oldFileRemoved: string
  // Error: a file with the new name already exists
  exists: string
  // Error: the file is saved under the new name, but the old one is still there
  oldFileNotRemoved: (file: string) => string
}

/**
 * What every store of the editor shares: where the content lives in the
 * repository, whether it can be written at all, and how an error of GitHub
 * becomes a message for the person at the screen.
 */
export function useContentRepo() {
  const { config, configured, target, client, signOut } = useEditorSession()
  const { t } = useNuxtApp().$i18n

  const contentDir = config.contentPath.replace(/\/+$/, '')

  /** Runs a call to GitHub and translates its errors. */
  async function guard<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run()
    } catch (error) {
      if (!(error instanceof GithubError)) throw error
      if (error.status === 401) {
        signOut()
        throw new Error(t('editor.errors.sessionExpired'))
      }
      if (error.status === 409 || error.status === 422) {
        throw new Error(t('editor.errors.conflict'))
      }
      if (error.status === 403 || error.status === 404) {
        throw new Error(t('editor.errors.forbidden'))
      }
      throw new Error(error.status ? t('editor.errors.github', { status: error.status, message: error.message }) : error.message)
    }
  }

  return { contentDir, canSave: configured, target, client, guard }
}

/**
 * The Markdown files of one folder below the content folder (posts, pages,
 * sidebar): list, load, write, remove. Every writing call is one commit,
 * except a rename, which is two.
 */
export function useContentFiles(dir: string) {
  const { contentDir, canSave, target, client, guard } = useContentRepo()

  const root = `${contentDir}/${dir}`
  const filePath = (stem: string) => `${root}/${stem}.md`

  async function list(): Promise<StoredFile[]> {
    const files = await client().listFiles(target.value, root)
    return files
      .filter(file => file.name.endsWith('.md'))
      .map(file => ({ stem: file.name.slice(0, -3), raw: file.text, sha: file.sha }))
  }

  /** The files of the folder without their content: one request, however many there are. */
  async function names(): Promise<FileName[]> {
    const files = await client().listNames(target.value, root)
    return files
      .filter(file => file.name.endsWith('.md'))
      .map(file => ({ stem: file.name.slice(0, -3), sha: file.sha }))
  }

  /** The content of the files named, as `names` gives them. */
  async function read(entries: FileName[]): Promise<StoredFile[]> {
    const files = await client().readFiles(target.value, entries.map(entry => ({ name: `${entry.stem}.md`, sha: entry.sha })))
    return files.map(file => ({ stem: file.name.slice(0, -3), raw: file.text, sha: file.sha }))
  }

  /** `null` if the file does not exist. */
  async function load(stem: string): Promise<StoredFile | null> {
    const file = await client().getFile(target.value, filePath(stem))
    return file ? { stem, raw: file.text, sha: file.sha } : null
  }

  /**
   * Writes `raw` under `stem` as a commit. `stored` is the loaded version,
   * `null` for a new file. If the name changed, the new file is created,
   * after that the old one disappears.
   */
  async function write(stem: string, raw: string, stored: StoredFile | null, texts: FileWriteTexts): Promise<StoredFile> {
    const api = client()
    const moved = stored !== null && stored.stem !== stem

    return await guard(async () => {
      if ((!stored || moved) && await api.getFile(target.value, filePath(stem))) {
        throw new Error(texts.exists)
      }

      const sha = await api.putFile(
        target.value,
        filePath(stem),
        raw,
        stored ? texts.changed : texts.created,
        stored && !moved ? stored.sha : undefined
      )

      if (stored && moved) {
        try {
          await api.deleteFile(target.value, filePath(stored.stem), texts.oldFileRemoved, stored.sha)
        } catch {
          throw new Error(texts.oldFileNotRemoved(`${stored.stem}.md`))
        }
      }

      return { stem, raw, sha }
    })
  }

  /** Replaces the loaded version of a file under its name, as one commit. */
  async function update(stored: StoredFile, raw: string, message: string): Promise<StoredFile> {
    const sha = await guard(() => client().putFile(target.value, filePath(stored.stem), raw, message, stored.sha))
    return { stem: stored.stem, raw, sha }
  }

  async function remove(stored: StoredFile, message: string): Promise<void> {
    await guard(() => client().deleteFile(target.value, filePath(stored.stem), message, stored.sha))
  }

  return { canSave, filePath, list, names, read, load, write, update, remove, guard }
}
