import { createResolver } from 'nuxt/kit'

const { resolve } = createResolver(import.meta.url)

// Default theme: a plain, neutral look and at the same time the template
// for your own themes. Contains only values and utility classes; overrides
// components of the core where needed by placing a file of the same name
// under app/components.
export default defineNuxtConfig({
  css: [resolve('./app/assets/css/main.css')]
})
