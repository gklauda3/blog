import type { StoredFile } from './useContentFiles'

export interface PostSummary {
  // File name without extension: `2026-08-19-my-post`
  stem: string
  postId: number
  title: string
  date: string
  categories: string[]
  pinned: boolean
  featured: boolean
  isDraft: boolean
  // The file behind the entry, so that the list can switch a flag or delete
  // the post without loading it again.
  stored: StoredFile
}

/** A loaded post together with what saving needs to know about the file. */
export type StoredPost = StoredFile

/** The two switches of a post that the list changes directly. */
export type PostFlag = 'featured' | 'pinned'

/**
 * Where the editor reads posts from and where it writes them to.
 *
 * With a configured repository that is GitHub, for reading as well: the
 * build of the site lags one deploy behind every save and would otherwise
 * show what was just saved in the old version. Without a repository the
 * editor reads the posts from the build and cannot save.
 */
export function usePostStore() {
  const files = useContentFiles(POSTS_DIR)
  const { t } = useNuxtApp().$i18n
  const blogText = useBlogText()

  function summary(stored: StoredFile, draft: PostDraft): PostSummary {
    return {
      stem: stored.stem,
      postId: draft.postId,
      title: draft.title,
      date: draft.date,
      categories: draft.categories,
      pinned: draft.pinned,
      featured: draft.featured,
      isDraft: draft.isDraft,
      stored
    }
  }

  async function listPosts(): Promise<PostSummary[]> {
    if (!files.canSave.value) {
      const posts = await queryCollection('posts').select('stem', 'postId', 'title', 'date', 'categories', 'pinned', 'featured', 'draft').all()
      return posts.map((post) => {
        const stem = post.stem.replace(`${POSTS_DIR}/`, '')
        return {
          stem,
          postId: post.postId,
          title: post.title ?? '',
          date: post.date,
          categories: [...post.categories],
          pinned: post.pinned,
          featured: post.featured,
          isDraft: post.draft,
          stored: { stem, raw: '', sha: '' }
        }
      })
    }

    return (await files.list()).map(stored => summary(stored, draftFromFile(stored.stem, stored.raw)))
  }

  /** `null` if the post does not exist. */
  async function loadPost(stem: string): Promise<{ draft: PostDraft, stored: StoredPost } | null> {
    if (!files.canSave.value) {
      const post = await queryCollection('posts').where('stem', '=', `${POSTS_DIR}/${stem}`).first()
      if (!post) return null
      const draft: PostDraft = {
        postId: post.postId,
        slug: postSlug(post.stem),
        title: post.title ?? '',
        description: post.description ?? '',
        date: post.date,
        image: post.image ?? '',
        categories: [...post.categories],
        tags: [...post.tags],
        featured: post.featured,
        featuredImage: post.featuredImage ?? '',
        pinned: post.pinned,
        isDraft: post.draft,
        markdown: stripFrontmatter(post.rawbody ?? '')
      }
      return { draft, stored: { stem, raw: '', sha: '' } }
    }

    const stored = await files.load(stem)
    return stored && { draft: draftFromFile(stem, stored.raw), stored }
  }

  /**
   * Writes the draft as a commit. `stored` is the loaded version, `null` for
   * a new post. If date or slug change, the file name changes: then the new
   * file is created, after that the old one disappears.
   */
  async function savePost(draft: PostDraft, stored: StoredPost | null): Promise<StoredPost> {
    return await files.write(postFileStem(draft), serializePostFile(draft, stored?.raw), stored, {
      created: blogText('editor.commit.postCreated', { title: draft.title }),
      changed: blogText('editor.commit.postChanged', { title: draft.title }),
      oldFileRemoved: blogText('editor.commit.oldFileRemoved', { title: draft.title }),
      exists: t('editor.post.errors.exists'),
      oldFileNotRemoved: file => t('editor.post.errors.oldFileNotRemoved', { file })
    })
  }

  /**
   * Switches "featured" or "pinned" of a post as one commit, without touching
   * anything else in the file. Returns the entry as it is afterwards.
   */
  async function setFlag(post: PostSummary, flag: PostFlag, value: boolean): Promise<PostSummary> {
    const draft = { ...draftFromFile(post.stem, post.stored.raw), [flag]: value }
    const messages: Record<PostFlag, string> = {
      featured: value
        ? blogText('editor.commit.postFeatured', { title: draft.title })
        : blogText('editor.commit.postUnfeatured', { title: draft.title }),
      pinned: value
        ? blogText('editor.commit.postPinned', { title: draft.title })
        : blogText('editor.commit.postUnpinned', { title: draft.title })
    }
    const stored = await files.update(post.stored, serializePostFile(draft, post.stored.raw), messages[flag])
    return summary(stored, draft)
  }

  /** Removes the file of the post as a commit. */
  async function deletePost(stored: StoredPost, title: string): Promise<void> {
    await files.remove(stored, blogText('editor.commit.postDeleted', { title }))
  }

  return { canSave: files.canSave, listPosts, loadPost, savePost, setFlag, deletePost }
}
