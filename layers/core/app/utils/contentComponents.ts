import ContentLink from '../components/ContentLink.vue'
import ContentMedia from '../components/ContentMedia.vue'

/**
 * How the texts of the blog render their elements, for the `components` of
 * every `ContentRenderer`: the public pages and the preview of the editor
 * share it, so that both show the same.
 */
export const contentComponents = { a: ContentLink, img: ContentMedia }
