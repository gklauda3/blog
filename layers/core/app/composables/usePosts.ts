import type { PostsCollectionItem } from '@nuxt/content'

// Fields the public pages need. The raw text (`rawbody`) is left out on
// purpose: it exists only for the editor and would bloat every page.
const PUBLIC_FIELDS = [
  'id', 'stem', 'path', 'title', 'description', 'body', 'excerpt',
  'postId', 'date', 'image', 'categories', 'tags', 'featured', 'featuredImage', 'pinned'
] as const

/** All posts, newest first. Shared by lists, slider and sidebar. */
export async function usePosts() {
  const { data } = await useAsyncData('posts', () => queryCollection('posts').select(...PUBLIC_FIELDS).all())

  return computed(() => sortByDate((data.value ?? []) as PostsCollectionItem[]))
}
