/**
 * Sign-in of the editor: via GitHub, with a session on the server. The token
 * stays there; the browser talks to the proxy `/api/github`.
 */
export function useEditorSession() {
  const config = useRuntimeConfig().public.editor
  const { loggedIn, user, clear } = useUserSession()
  const { t } = useNuxtApp().$i18n

  // Without a repository there is nowhere to save to.
  const configured = computed(() => Boolean(config.repository))
  const signedIn = computed(() => loggedIn.value)
  const target = computed(() => ({ repository: config.repository, branch: config.branch }))

  function client() {
    return createGithubClient('/api/github', {
      unreachable: t('editor.github.unreachable'),
      queryFailed: t('editor.github.queryFailed'),
      changedElsewhere: t('editor.errors.conflict')
    })
  }

  async function signOut() {
    await clear()
  }

  return { config, configured, signedIn, user, target, client, signOut }
}
