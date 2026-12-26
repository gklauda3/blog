// Two instances from the same blog: the public site is built statically and
// without the editor. With BLOG_ADMIN=1 the administration is built, a
// separate instance with a server that runs under a different address.
const admin = process.env.BLOG_ADMIN === '1'

// Theme, core and editor come from the software, in whose folder `sites/`
// this blog lies while it is built and developed. For a look of your own,
// copy `themes/default` of the software to `theme/` here and put './theme'
// in place of '../../themes/default'.
export default defineNuxtConfig({
  extends: ['../../themes/default', ...(admin ? ['../../layers/editor'] : []), '../../layers/core'],

  // Language of the blog: texts of the interface, dates and the `lang`
  // attribute of the pages. The editor follows the browser.
  i18n: {
    defaultLocale: 'en'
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
