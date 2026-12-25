/** The loaded version of `categories.yml`. Both fields are empty without a repository or while the file does not exist. */
export interface StoredCategories {
  raw: string
  sha: string
}

export interface LoadedCategories {
  // What the file says, not cleaned up yet.
  entries: CategoryEntry[]
  // The categories of every post, drafts included: for the counts, and for
  // the categories the file does not name yet.
  posts: Array<{ categories: string[] }>
  stored: StoredCategories
}

/**
 * Where the editor reads the tree of the categories from and where it writes
 * it to: `categories.yml` in the repository if one is configured, otherwise
 * the build (view only).
 */
export function useCategoryStore() {
  const { contentDir, canSave, target, client, guard } = useContentRepo()
  const blogText = useBlogText()
  const postStore = usePostStore()

  const path = `${contentDir}/${CATEGORIES_FILE}`

  async function loadCategories(): Promise<LoadedCategories> {
    // Both are started before the first wait: a query of the build needs the
    // context it was called in.
    const file = canSave.value
      ? client().getFile(target.value, path).then(found => ({ entries: categoriesFromYaml(found?.text ?? ''), stored: { raw: found?.text ?? '', sha: found?.sha ?? '' } }))
      : queryCollection('categories').first().then(data => ({ entries: categoriesFromData(data), stored: { raw: '', sha: '' } }))
    const [loaded, posts] = await Promise.all([file, postStore.listPosts()])
    return { ...loaded, posts: posts.map(post => ({ categories: post.categories })) }
  }

  /** Writes the tree as one commit. No post changes with it. */
  async function saveCategories(entries: CategoryEntry[], stored: StoredCategories): Promise<StoredCategories> {
    const raw = serializeCategories(entries, stored.raw)
    const sha = await guard(() => client().putFile(target.value, path, raw, blogText('editor.commit.categoriesChanged'), stored.sha || undefined))
    return { raw, sha }
  }

  return { canSave, loadCategories, saveCategories }
}
