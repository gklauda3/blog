import type { FileName, StoredFile } from './useContentFiles'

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

/** A post as the list of all posts names it: without its content. */
export type PostEntry = FileName

/** One section of a post, as the search window shows it. */
export interface PostSearchSection {
  id: string
  stem: string
  title: string
  /** Heading of the section, if it is not the beginning of the post. */
  heading?: string
  text: string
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

  const stemOf = (collectionStem: string) => collectionStem.replace(`${POSTS_DIR}/`, '')

  /**
   * All posts by name only, newest first: the file name begins with the date.
   * One request, however many posts there are; the list reads the content of
   * the page it shows with `loadSummaries`.
   */
  async function listEntries(): Promise<PostEntry[]> {
    const entries = files.canSave.value
      ? await files.names()
      : (await queryCollection('posts').select('stem').all()).map(post => ({ stem: stemOf(post.stem), sha: '' }))
    return entries.sort((a, b) => b.stem.localeCompare(a.stem))
  }

  /** The posts behind some entries of `listEntries`. */
  async function loadSummaries(entries: PostEntry[]): Promise<PostSummary[]> {
    if (!entries.length) return []
    if (files.canSave.value) {
      return (await files.read(entries)).map(stored => summary(stored, draftFromFile(stored.stem, stored.raw)))
    }
    const posts = await queryCollection('posts')
      .where('stem', 'IN', entries.map(entry => `${POSTS_DIR}/${entry.stem}`))
      .select('stem', 'postId', 'title', 'date', 'categories', 'pinned', 'featured', 'draft')
      .all()
    return posts.map((post) => {
      const stem = stemOf(post.stem)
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

  /**
   * What the search window looks through itself: the text of posts, cut into
   * sections, as the build of this instance holds it. The published posts
   * are searched in the index of the public site (usePagefind), which is
   * rewritten with every publication; that leaves the drafts, which have no
   * page there (`draftsOnly`). Without that index it is every post.
   *
   * Posts added since the build are found by title and categories only, and
   * a draft changed since by its old wording, until the next build.
   */
  async function searchSections(draftsOnly: boolean): Promise<PostSearchSection[]> {
    const [all, sections] = await Promise.all([
      queryCollection('posts').select('path', 'stem', 'title', 'draft').all(),
      queryCollectionSearchSections('posts')
    ])
    const built = draftsOnly ? all.filter(post => post.draft) : all
    const byPath = new Map(built.map(post => [post.path, post]))
    const result: PostSearchSection[] = sections.flatMap((section) => {
      const post = byPath.get(section.id.split('#')[0] ?? '')
      if (!post) return []
      const title = post.title ?? ''
      return [{
        id: section.id,
        stem: stemOf(post.stem),
        title,
        heading: section.level > 1 && section.title !== title ? section.title : undefined,
        text: section.content
      }]
    })
    if (files.canSave.value) {
      const known = new Set(all.map(post => stemOf(post.stem)))
      const added = (await files.names()).filter(entry => !known.has(entry.stem))
      for (const post of await loadSummaries(added)) {
        result.push({ id: post.stem, stem: post.stem, title: post.title, text: post.categories.join(' · ') })
      }
    }
    return result
  }

  /**
   * The next free number for a new post. The build knows the numbers of the
   * posts it was built with; the ones added since are read.
   */
  async function nextPostId(): Promise<number> {
    const built = await queryCollection('posts').select('stem', 'postId').all()
    const ids = built.map(post => post.postId)
    if (files.canSave.value) {
      const known = new Set(built.map(post => stemOf(post.stem)))
      const added = (await files.names()).filter(entry => !known.has(entry.stem))
      ids.push(...(await loadSummaries(added)).map(post => post.postId))
    }
    return Math.max(0, ...ids) + 1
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

  return { canSave: files.canSave, listPosts, listEntries, loadSummaries, searchSections, nextPostId, loadPost, savePost, setFlag, deletePost }
}
