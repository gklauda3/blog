import { defineContentConfig } from '@nuxt/content'
import { defineBlogCollections } from '../../layers/core/content/collections'

export default defineContentConfig({
  collections: defineBlogCollections()
})
