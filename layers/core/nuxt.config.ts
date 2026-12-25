// Core: blog logic and neutral components. Knows no look of its own, only
// the variables and utility classes that a theme provides.
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/content', '@nuxtjs/i18n'],

  // Interface texts. A blog has one language: a site sets `i18n.defaultLocale`
  // and the public pages are built in it, without language prefixes in the
  // address and without looking at the browser. Each layer brings its texts
  // under `i18n/locales`; texts of the same language are merged.
  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'en',
    detectBrowserLanguage: false,
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' }
    ]
  },

  // The blog has one fixed look per theme, no light/dark switch.
  ui: {
    colorMode: false
  },

  // Nuxt Content builds a throwaway index from the Markdown files. The SQLite
  // built into Node saves a native package for that (Node 22.5 or later).
  content: {
    experimental: {
      sqliteConnector: 'native'
    }
  },

  compatibilityDate: '2026-01-01'
})
