// The texts of the interface are a file of their own that the app fetches
// when it starts (`/_i18n/<hash>/<language>/messages.json`). The hash changes
// whenever a text changes. A page that was opened before such a build went
// online still starts the old app, the old file is gone, and the i18n module
// carries on without texts: every label on the page would turn into its key
// (`embed.load`). The same happens when the request fails on a bad connection.
//
// So when the texts of the language are missing, the page is loaded again,
// once: that brings the current page with the current files. If the texts
// are still missing after that (no connection), a page that came complete
// from the server is left as it is. It shows the right texts and its links
// work the plain way; starting the app would only replace them by keys.

const STORAGE_KEY = 'blog:locale-reload'

/** Whether this page has already been reloaded for missing texts. */
function alreadyReloaded(): boolean {
  try {
    if (sessionStorage.getItem(STORAGE_KEY) === location.pathname) return true
    sessionStorage.setItem(STORAGE_KEY, location.pathname)
    return false
  }
  catch {
    // Without a place to remember it, reloading could go on for ever.
    return true
  }
}

const never = () => new Promise<void>(() => {})

export default defineNuxtPlugin({
  name: 'blog:locale-guard',
  dependsOn: ['i18n:plugin:route-locale-detect'],
  async setup(nuxtApp) {
    const i18n = nuxtApp.$i18n as {
      locale: { value: string }
      getLocaleMessage: (locale: string) => Record<string, unknown> | undefined
    }
    const messages = i18n.getLocaleMessage(i18n.locale.value)
    if (messages && Object.keys(messages).length) {
      try {
        sessionStorage.removeItem(STORAGE_KEY)
      }
      catch {
        // Nothing to clear.
      }
      return
    }

    if (!alreadyReloaded()) {
      location.reload()
      await never()
    }
    // A page rendered in the browser (the administration) has nothing to
    // fall back on: it starts and shows keys rather than nothing.
    if (nuxtApp.isHydrating) await never()
  }
})
