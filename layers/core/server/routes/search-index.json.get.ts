import { queryCollection } from '@nuxt/content/server'

// The light index of the search window: title, description, date and terms
// of every published post, newest first, without the text. A static site
// writes it once as a file; the window fetches it when it is first opened,
// so no page carries it.
export default defineEventHandler(async (event) => {
  const posts = await queryCollection(event, 'posts')
    .where('draft', '=', false)
    .select('postId', 'stem', 'title', 'description', 'date', 'categories', 'tags')
    .all()

  return sortByDate(posts).map(post => ({
    postId: post.postId,
    stem: post.stem,
    title: post.title,
    description: post.description,
    date: post.date,
    categories: post.categories,
    tags: post.tags
  }))
})
