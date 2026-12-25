export interface PostSummary {
  // File name without extension: `2026-08-19-my-post`
  stem: string
  postId: number
  title: string
  date: string
  pinned: boolean
  featured: boolean
}

/** A loaded post together with what saving needs to know about the file. */
export interface StoredPost {
  stem: string
  // Version of the file the draft is based on. Empty without a repository.
  raw: string
  // Checksum of this version at GitHub: saving replaces only exactly that one.
  sha: string
}

/**
 * Where the editor reads posts from and where it writes them to.
 *
 * With a configured repository that is GitHub, for reading as well: the
 * build of the site lags one deploy behind every save and would otherwise
 * show what was just saved in the old version. Without a repository the
 * editor reads the posts from the build and cannot save.
 */
export function usePostStore() {
  const { config, configured, target, client, signOut } = useEditorSession()
  const { t } = useNuxtApp().$i18n
  const blogText = useBlogText()

  const postsDir = `${config.contentPath.replace(/\/+$/, '')}/${POSTS_DIR}`
  const repoPath = (stem: string) => `${postsDir}/${stem}.md`

  async function listPosts(): Promise<PostSummary[]> {
    if (!configured.value) {
      const posts = await queryCollection('posts').select('stem', 'postId', 'title', 'date', 'pinned', 'featured').all()
      return posts.map(post => ({
        stem: post.stem.replace(`${POSTS_DIR}/`, ''),
        postId: post.postId,
        title: post.title ?? '',
        date: post.date,
        pinned: post.pinned,
        featured: post.featured
      }))
    }

    const files = await client().listFiles(target.value, postsDir)
    return files.filter(file => file.name.endsWith('.md')).map((file) => {
      const stem = file.name.slice(0, -3)
      const draft = draftFromFile(stem, file.text)
      return { stem, postId: draft.postId, title: draft.title, date: draft.date, pinned: draft.pinned, featured: draft.featured }
    })
  }

  /** `null` if the post does not exist. */
  async function loadPost(stem: string): Promise<{ draft: PostDraft, stored: StoredPost } | null> {
    if (!configured.value) {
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
        markdown: stripFrontmatter(post.rawbody ?? '')
      }
      return { draft, stored: { stem, raw: '', sha: '' } }
    }

    const file = await client().getFile(target.value, repoPath(stem))
    if (!file) return null
    return { draft: draftFromFile(stem, file.text), stored: { stem, raw: file.text, sha: file.sha } }
  }

  /**
   * Writes the draft as a commit. `stored` is the loaded version, `null` for
   * a new post. If date or slug change, the file name changes: then the new
   * file is created, after that the old one disappears.
   */
  async function savePost(draft: PostDraft, stored: StoredPost | null): Promise<StoredPost> {
    const api = client()
    const stem = postFileStem(draft)
    const moved = stored !== null && stored.stem !== stem
    const raw = serializePostFile(draft, stored?.raw)

    try {
      if ((!stored || moved) && await api.getFile(target.value, repoPath(stem))) {
        throw new Error(t('editor.post.errors.exists'))
      }

      const sha = await api.putFile(
        target.value,
        repoPath(stem),
        raw,
        stored ? blogText('editor.commit.postChanged', { title: draft.title }) : blogText('editor.commit.postCreated', { title: draft.title }),
        stored && !moved ? stored.sha : undefined
      )

      if (stored && moved) {
        try {
          await api.deleteFile(target.value, repoPath(stored.stem), blogText('editor.commit.oldFileRemoved', { title: draft.title }), stored.sha)
        } catch {
          throw new Error(t('editor.post.errors.oldFileNotRemoved', { file: `${stored.stem}.md` }))
        }
      }

      return { stem, raw, sha }
    } catch (error) {
      if (!(error instanceof GithubError)) throw error
      if (error.status === 401) {
        signOut()
        throw new Error(t('editor.post.errors.sessionExpired'))
      }
      if (error.status === 409 || error.status === 422) {
        throw new Error(t('editor.post.errors.conflict'))
      }
      if (error.status === 403 || error.status === 404) {
        throw new Error(t('editor.post.errors.forbidden'))
      }
      throw new Error(error.status ? t('editor.post.errors.github', { status: error.status, message: error.message }) : error.message)
    }
  }

  return { canSave: configured, listPosts, loadPost, savePost }
}
