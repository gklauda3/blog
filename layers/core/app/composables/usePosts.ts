import type { PostsCollectionItem } from '@nuxt/content'
import type { CategoryEntry } from '../../shared/utils/categoryTree'
import type { PostIndexEntry, TermKind } from '../../shared/utils/postIndex'

// How the public pages get their posts
//
// A page is built statically, and everything its data handlers return is
// shipped with it (`_payload.json`). So no handler returns the collection:
// each one reads the light index of all posts (no text), works out which
// posts the page shows, fetches only those with their text and returns just
// that. What scales with the number of posts stays on the server.
//
// Every key names the page and its parameters. Pages built ahead keep their
// data under these keys, and a visitor moving from one to the next gets the
// stored data of the target instead of a new query.
//
// The raw text (`rawbody`) is never queried here: it exists only for the
// editor.
//
// Drafts are left out where the index is read. Every list, the neighbours of
// a post, the sidebar and the search are worked out from the index, and a
// post that is not in it has no page.

const INDEX_FIELDS = ['postId', 'stem', 'title', 'description', 'date', 'pinned', 'featured', 'categories', 'tags'] as const
const LIST_FIELDS = ['postId', 'stem', 'title', 'date', 'image', 'imageThumb', 'imageWidth', 'imageHeight', 'pinned', 'body', 'excerpt'] as const
const POST_FIELDS = ['postId', 'stem', 'title', 'description', 'date', 'image', 'imageThumb', 'imageWidth', 'imageHeight', 'pinned', 'categories', 'tags', 'body'] as const
const SLIDE_FIELDS = ['postId', 'stem', 'title', 'description', 'date', 'image', 'featuredImage'] as const

/** What `PostCard` renders: an entry of a list (excerpt, or the text if there is none) or a whole post. */
export type PostCardItem
  = Pick<PostsCollectionItem, 'postId' | 'stem' | 'title' | 'date'>
    & Partial<Pick<PostsCollectionItem, 'image' | 'imageThumb' | 'imageWidth' | 'imageHeight' | 'pinned' | 'categories' | 'tags' | 'body' | 'excerpt'>>

/** What a slide of the slider renders. */
export type FeaturedSlide = Pick<PostsCollectionItem, 'postId' | 'stem' | 'title' | 'description' | 'image' | 'featuredImage'>

/** An entry of the search index and of the search results. */
export type SearchEntry = Pick<PostIndexEntry, 'postId' | 'stem' | 'title' | 'description' | 'date' | 'categories' | 'tags'>

export interface PostPageData {
  posts: PostCardItem[]
  // Number of all posts of the list, for the pagination.
  total: number
}

// While the site is built, thousands of pages ask for the same index in one
// process and the content cannot change in between: it is read once. A
// running server (development, admin instance) reads it per request.
let indexOfBuild: Promise<PostIndexEntry[]> | undefined

function fetchPostIndex(): Promise<PostIndexEntry[]> {
  const load = () => queryCollection('posts').where('draft', '=', false).select(...INDEX_FIELDS).all() as Promise<PostIndexEntry[]>
  if (!import.meta.prerender) return load()
  return indexOfBuild ??= load()
}

// The tree of the categories, read once per build like the index.
let categoriesOfBuild: Promise<CategoryEntry[]> | undefined

function fetchCategoryEntries(): Promise<CategoryEntry[]> {
  const load = async (): Promise<CategoryEntry[]> => (await queryCollection('categories').first())?.categories ?? []
  if (!import.meta.prerender) return load()
  return categoriesOfBuild ??= load()
}

/** The given posts as list entries, in the order of `ids`. */
async function fetchListItems(ids: number[]): Promise<PostCardItem[]> {
  if (!ids.length) return []
  const rows = await queryCollection('posts').where('postId', 'IN', ids).select(...LIST_FIELDS).all()

  // A list entry shows the excerpt and falls back to the text only for a post
  // without excerpt marker. The text of the others would be shipped unused.
  return orderByIds(rows, ids).map(row => (row.excerpt ? { ...row, body: undefined } : row))
}

/** One page of the post list: pinned posts first, then newest first. */
export async function usePostListPage(page: number, perPage: number) {
  const nuxtApp = useNuxtApp()

  const { data } = await useAsyncData(`post-list-${page}`, async (): Promise<PostPageData> => {
    const listed = sortForList(await fetchPostIndex())
    const ids = pageSlice(listed, page, perPage).map(post => post.postId)
    return { posts: await nuxtApp.runWithContext(() => fetchListItems(ids)), total: listed.length }
  })

  return computed<PostPageData>(() => data.value ?? { posts: [], total: 0 })
}

/** The featured posts for the slider, newest first. */
export async function useFeaturedPosts() {
  const { data } = await useAsyncData('featured-posts', async (): Promise<FeaturedSlide[]> => {
    const rows = await queryCollection('posts').where('featured', '=', true).where('draft', '=', false).select(...SLIDE_FIELDS).all()
    return sortByDate(rows).map(({ date: _date, ...slide }) => slide)
  })

  return computed(() => data.value ?? [])
}

/**
 * One page of a category or a tag, newest first. A category also shows the
 * posts of the categories below it. `name` is empty when no post has the term.
 */
export async function useTermPage(kind: TermKind, slug: string, page: number, perPage: number) {
  const nuxtApp = useNuxtApp()

  const { data } = await useAsyncData(`term-${kind}-${slug}-${page}`, async (): Promise<PostPageData & { name: string }> => {
    // Both are started before the first wait: a query needs the context it was called in.
    const [index, entries] = await Promise.all([fetchPostIndex(), kind === 'category' ? fetchCategoryEntries() : []])
    const sorted = sortByDate(index)
    const branch = categoryBranch(entries, slug)
    const matching = branch.size
      ? sorted.filter(post => post.categories.some(name => branch.has(termSlug(name))))
      : postsOfTerm(sorted, kind, slug)
    if (!matching.length) return { name: '', posts: [], total: 0 }

    const ids = pageSlice(matching, page, perPage).map(post => post.postId)
    return {
      // A category that only has posts through the ones below it is named by the tree alone.
      name: categoryName(entries, slug) ?? termName(matching, kind, slug),
      posts: await nuxtApp.runWithContext(() => fetchListItems(ids)),
      total: matching.length
    }
  })

  return computed(() => data.value ?? { name: '', posts: [], total: 0 })
}

/** One post with its text, and title and address of its neighbours. */
export async function usePostPage(postId: number) {
  const nuxtApp = useNuxtApp()

  const { data } = await useAsyncData(`post-${postId}`, async () => {
    const { found, older, newer } = postNeighbours(await fetchPostIndex(), postId)
    if (!found) return null

    const post = await nuxtApp.runWithContext(() =>
      queryCollection('posts').where('postId', '=', postId).select(...POST_FIELDS).first()
    )
    return post ? { post, older, newer } : null
  })

  return data
}

/** The most recent posts as links, for the sidebar. */
export async function useRecentPosts(count: number) {
  const { data } = await useAsyncData(`recent-posts-${count}`, async () => recentPosts(await fetchPostIndex(), count))

  return computed(() => data.value ?? [])
}

/** The categories as a tree with their number of posts, for the sidebar. Categories without a post are left out. */
export async function useCategoryTree() {
  const { locale } = useI18n()
  const language = locale.value

  const { data } = await useAsyncData('category-tree', async () => {
    const [index, entries] = await Promise.all([fetchPostIndex(), fetchCategoryEntries()])
    return withoutEmptyCategories(categoryTree(entries, index, language))
  })

  return computed(() => data.value ?? [])
}

/**
 * The index the search page filters in the browser: title, description, date,
 * address, categories and tags of every post, newest first. It carries no
 * text, so the search does not cover the full text of the posts. Only the
 * search page loads it.
 */
export async function useSearchIndex() {
  const { data } = await useAsyncData('search-index', async (): Promise<SearchEntry[]> =>
    sortByDate(await fetchPostIndex()).map(post => ({
      postId: post.postId,
      stem: post.stem,
      title: post.title,
      description: post.description,
      date: post.date,
      categories: post.categories,
      tags: post.tags
    }))
  )

  return computed(() => data.value ?? [])
}
