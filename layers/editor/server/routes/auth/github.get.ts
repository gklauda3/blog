// Sign-in via GitHub. The first call redirects to GitHub, the way back lands
// here again; the module checks the state on the way and exchanges the code for
// the token. Only those who can write to the configured repository get in.

import type { H3Event } from 'h3'

const NEXT_COOKIE = 'editor-next'

function loginPage(reason: 'account' | 'permission' | 'setup' | 'login'): string {
  return `/admin/login?error=${reason}`
}

export default defineOAuthGitHubEventHandler({
  async onSuccess(received, { user, tokens }) {
    // The module describes the event with a newer type; it is the same.
    const event = received as unknown as H3Event
    const config = useRuntimeConfig(event)
    const repository = config.public.editor.repository
    const login = String(user.login ?? '')

    const allowed = String(config.editor.allowedUsers ?? '')
      .split(',').map(name => name.trim().toLowerCase()).filter(Boolean)
    if (allowed.length && !allowed.includes(login.toLowerCase())) {
      return sendRedirect(event, loginPage('account'))
    }

    // Write permission: GitHub states it on the repository. If the token does
    // not see the repository at all (app not installed there), the answer is 404.
    let mayPush = false
    try {
      const repo = await $fetch<{ permissions?: { push?: boolean } }>(`${config.oauth.github.apiURL}/repos/${repository}`, {
        headers: {
          'Accept': 'application/vnd.github+json',
          'Authorization': `Bearer ${tokens.access_token}`,
          'User-Agent': 'blog-editor'
        }
      })
      mayPush = repo.permissions?.push === true
    } catch {
      mayPush = false
    }
    if (!repository || !mayPush) return sendRedirect(event, loginPage('permission'))

    await setUserSession(event, {
      user: {
        login,
        name: typeof user.name === 'string' && user.name ? user.name : login,
        avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : ''
      },
      secure: tokensFromResponse(tokens)
    })

    // Back to where the sign-in was demanded, but only within the editor.
    const next = getCookie(event, NEXT_COOKIE) ?? ''
    deleteCookie(event, NEXT_COOKIE, { path: '/' })
    return sendRedirect(event, /^\/admin(\/|$|\?)/.test(next) ? next : '/admin')
  },

  onError(received, error) {
    const event = received as unknown as H3Event
    console.error('GitHub sign-in:', error.message)
    const missing = /missing|NUXT_OAUTH/i.test(error.message)
    return sendRedirect(event, loginPage(missing ? 'setup' : 'login'))
  }
})
