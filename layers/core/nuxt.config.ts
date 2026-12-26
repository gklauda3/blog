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
      { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' },
      { code: 'fr', language: 'fr-FR', name: 'Français', file: 'fr.json' },
      { code: 'it', language: 'it-IT', name: 'Italiano', file: 'it.json' },
      { code: 'es', language: 'es-ES', name: 'Español', file: 'es.json' },
      { code: 'nl', language: 'nl-NL', name: 'Nederlands', file: 'nl.json' },
      { code: 'pl', language: 'pl-PL', name: 'Polski', file: 'pl.json' },
      { code: 'pt', language: 'pt-PT', name: 'Português', file: 'pt.json' },
      { code: 'sv', language: 'sv-SE', name: 'Svenska', file: 'sv.json' },
      { code: 'cs', language: 'cs-CZ', name: 'Čeština', file: 'cs.json' }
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

  // What the static build writes, and what it does about dead links, is in
  // `modules/prerender.ts`.

  // `nuxi generate` leaves a link `dist` to its output in the site folder.
  // Nuxt keeps `.output` out of its file watching but not that link, and
  // with the thousands of pages of a large site behind it the dev server
  // stops answering during start-up.
  ignore: ['dist', 'dist/**'],

  // The server adds imports for the functions of `shared/utils` to every
  // file that uses one of them, and that includes the bundled files of the
  // app in the build folder, which already carry these functions: the build
  // then fails with "symbol has already been declared". The build folder is
  // only spared this where it lies under `node_modules`, which a freshly
  // copied site (a build at a host) does not have yet.
  nitro: {
    imports: {
      exclude: [/[\\/]\.nuxt[\\/]/]
    }
  },

  // A page names its scripts as preloads by default. The browser then fetches
  // them with the same urgency as the stylesheet and the first image, and on
  // a slow connection the text and that image appear later for it. A blog
  // page is readable without its scripts: they are fetched when the browser
  // reaches them at the end of the page, after what the reader sees first.
  hooks: {
    'build:manifest'(manifest) {
      for (const file of Object.values(manifest)) {
        file.preload = false
        file.prefetch = false
      }
    }
  },

  compatibilityDate: '2026-01-01'
})
