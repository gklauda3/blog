// Tells the editors when the administration runs an older state of the
// software than its repository holds, and rebuilds it at the push of a button.
//
// The build notes the commit of the software it used (`softwareCommit`, see
// the `nuxt.config.ts` of this layer). The browser asks GitHub for the newest
// one; for a public repository that needs no sign-in. The answer is kept for
// a while, so that moving through the administration does not ask again.
//
// The host builds the administration from the repository of the blog and
// only watches that one. The button therefore writes the newest commit of
// the software into the file `software.json` there: a commit like any other
// save, and the one change the host rebuilds the administration for (see the
// "Ignored Build Step" in docs/setup.md). The file is only that signal; every
// build takes the latest state of the software anyway.

const CHECK_KEY = 'blog:software-check'
const STARTED_KEY = 'blog:software-rebuild'
const CHECK_EVERY_MS = 30 * 60 * 1000
// A commit, in either of Git's formats: 40 characters (SHA-1) or 64 (SHA-256).
const COMMIT = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/

export const SOFTWARE_FILE = 'software.json'

interface StoredCheck {
  sha: string
  at: number
}

function read<T>(key: string): T | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? undefined
  }
  catch {
    return undefined
  }
}

function store(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  }
  catch {
    // Without storage the check simply runs again.
  }
}

/** Newest commit of the software; nothing when GitHub cannot be asked. */
async function latestCommit(repository: string): Promise<string | undefined> {
  const known = read<StoredCheck>(CHECK_KEY)
  if (known && Date.now() - known.at < CHECK_EVERY_MS) return known.sha
  try {
    const response = await fetch(`https://api.github.com/repos/${repository}/commits/HEAD`, {
      headers: { Accept: 'application/vnd.github.sha' }
    })
    if (!response.ok) return undefined
    const sha = (await response.text()).trim()
    if (!COMMIT.test(sha)) return undefined
    store(CHECK_KEY, { sha, at: Date.now() })
    return sha
  }
  catch {
    return undefined
  }
}

export function useSoftwareUpdate() {
  const { config, configured, signedIn, target, client } = useEditorSession()
  const { t } = useNuxtApp().$i18n
  const blogText = useBlogText()
  const toast = useToast()

  // The file lies next to the content folder, at the root of the blog.
  const path = [...String(config.contentPath).split('/').slice(0, -1), SOFTWARE_FILE].join('/')

  async function rebuild(latest: string) {
    try {
      const file = await client().getFile(target.value, path)
      await client().putFile(target.value, path, `${JSON.stringify({ commit: latest }, null, 2)}\n`, blogText('editor.commit.softwareUpdated'), file?.sha)
      store(STARTED_KEY, latest)
      toast.add({
        title: t('editor.update.started'),
        description: t('editor.update.startedHint'),
        icon: 'i-lucide-hammer',
        color: 'success',
        duration: 0
      })
    }
    catch {
      toast.add({
        title: t('editor.update.failed'),
        description: t('editor.update.failedHint'),
        icon: 'i-lucide-triangle-alert',
        color: 'error',
        duration: 0
      })
    }
  }

  /** Looks for a newer state once and says so; silent when there is none or it cannot tell. */
  async function check() {
    if (!configured.value || !signedIn.value) return
    const current = String(config.softwareCommit ?? '')
    const repository = String(config.softwareRepository ?? '')
    if (!COMMIT.test(current) || !/^[\w.-]+\/[\w.-]+$/.test(repository)) return

    const latest = await latestCommit(repository)
    // A rebuild that was started here is on its way: no second notice for it.
    if (!latest || latest === current || read<string>(STARTED_KEY) === latest) return

    toast.add({
      title: t('editor.update.title'),
      description: t('editor.update.description'),
      icon: 'i-lucide-refresh-cw',
      color: 'info',
      duration: 0,
      actions: [{ label: t('editor.update.action'), onClick: () => void rebuild(latest) }]
    })
  }

  return { check }
}
