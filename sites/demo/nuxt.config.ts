// Two instances from the same site: the public site is built statically and
// without the editor. With BLOG_ADMIN=1 the admin instance is built, a
// separate instance with a server that runs under a different address. The
// public site does not know it and links to it nowhere.
const admin = process.env.BLOG_ADMIN === '1'

// A site picks its theme and brings its content. The theme comes first so
// that its components can override those of the editor and the core.
export default defineNuxtConfig({
  extends: ['../../themes/default', ...(admin ? ['../../layers/editor'] : []), '../../layers/core'],

  // This example lives in the repository of the software under sites/demo. A
  // site in its own repository does not need these paths: there the defaults
  // `content` and `public` apply.
  runtimeConfig: {
    public: {
      editor: {
        contentPath: 'sites/demo/content',
        publicPath: 'sites/demo/public'
      }
    }
  },

  devServer: {
    port: 3200
  },

  // Static delivery: starting from the home page all linked pages are built;
  // the search is linked nowhere and is therefore listed here.
  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ['/', '/search']
    }
  },

  compatibilityDate: '2026-01-01'
})
