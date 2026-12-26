import { execFileSync } from 'node:child_process'
import { createResolver } from 'nuxt/kit'

const { resolve } = createResolver(import.meta.url)

// The state of the software this instance is built from: its commit, and its
// repository if that is one at GitHub. The administration compares the commit
// with the newest one there and offers to rebuild itself (`useSoftwareUpdate`).
function softwareState(): { commit: string, repository: string } {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: resolve('.'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  try {
    const commit = git('rev-parse', 'HEAD')
    const repository = /^(?:https:\/\/|git@)github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(git('remote', 'get-url', 'origin'))?.[1] ?? ''
    return { commit, repository }
  }
  catch {
    // Not a Git checkout: then there is nothing to compare.
    return { commit: '', repository: '' }
  }
}
const software = softwareState()

// Editor under /admin, with a small server part for the sign-in via GitHub.
// The public site is built without this layer; the administration is an
// instance of its own (see `extends` in the project).
export default defineNuxtConfig({
  modules: ['nuxt-auth-utils'],

  // Texts of the editor, merged with those of the core layer.
  i18n: {
    locales: [
      { code: 'en', file: 'en.json' },
      { code: 'de', file: 'de.json' },
      { code: 'fr', file: 'fr.json' },
      { code: 'it', file: 'it.json' },
      { code: 'es', file: 'es.json' },
      { code: 'nl', file: 'nl.json' },
      { code: 'pl', file: 'pl.json' },
      { code: 'pt', file: 'pt.json' },
      { code: 'sv', file: 'sv.json' },
      { code: 'cs', file: 'cs.json' }
    ]
  },

  css: [resolve('./app/assets/css/editor.css')],

  // Nobody shares a link into the administration: no pictures for sharing.
  shareImages: { enabled: false },

  runtimeConfig: {
    editor: {
      // GitHub accounts that may sign in, separated by commas. Empty: every
      // account with write permission on the repository. NUXT_EDITOR_ALLOWED_USERS
      allowedUsers: ''
    },
    // The GitHub App of the sign-in: NUXT_OAUTH_GITHUB_CLIENT_ID and
    // NUXT_OAUTH_GITHUB_CLIENT_SECRET. Only a test changes the addresses.
    oauth: {
      github: {
        clientId: '',
        clientSecret: '',
        authorizationURL: 'https://github.com/login/oauth/authorize',
        tokenURL: 'https://github.com/login/oauth/access_token',
        apiURL: 'https://api.github.com'
      }
    },
    public: {
      editor: {
        // GitHub repository as `owner/name`. Empty means: the editor shows
        // the posts from the build and cannot save.
        // Can be overridden with NUXT_PUBLIC_EDITOR_REPOSITORY.
        repository: '',
        branch: 'main',
        // Content folder of the project, seen from the root of the repository.
        contentPath: 'content',
        // Folder of the public files; the media library stores images in it
        // under uploads/<year>/<month>/.
        publicPath: 'public',
        // Filled in while building, see `softwareState` above.
        softwareCommit: software.commit,
        softwareRepository: software.repository
      }
    }
  },

  // The AVIF encoder ships a WebAssembly file; Vite's dependency pre-bundling
  // in dev mode would lose its path.
  vite: {
    optimizeDeps: {
      exclude: ['@jsquash/avif']
    }
  },

  // The administration belongs in no search engine, not even with the blog
  // pages that this instance also serves for viewing.
  routeRules: {
    '/**': { headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/admin/**': { ssr: false }
  },

  // The administration renders the blog pages when they are asked for.
  // Writing them all in advance, as the static build of the public site
  // does, would take a large site many minutes and put a second copy of the
  // whole blog into this instance.
  hooks: {
    'nitro:config'(config) {
      config.prerender = { ...config.prerender, crawlLinks: false, routes: [] }
    }
  },

  compatibilityDate: '2026-01-01'
})
