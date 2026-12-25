import type { StoredFile } from './useContentFiles'

export interface PageSummary {
  // File name without extension, which is the slug: `about`
  stem: string
  title: string
  isDraft: boolean
  // The file behind the entry, so that the list can delete the page without loading it again.
  stored: StoredFile
}

/**
 * Where the editor reads static pages from and where it writes them to: the
 * repository if one is configured, otherwise the build (view only). Same
 * rules as for posts, see `usePostStore`.
 */
export function usePageStore() {
  const files = useContentFiles(PAGES_DIR)
  const { t } = useNuxtApp().$i18n
  const blogText = useBlogText()

  const stemOf = (stem: string) => stem.replace(`${PAGES_DIR}/`, '')

  async function listPages(): Promise<PageSummary[]> {
    if (!files.canSave.value) {
      const pages = await queryCollection('pages').select('stem', 'title', 'draft').all()
      return pages.map(page => ({ stem: stemOf(page.stem), title: page.title ?? '', isDraft: page.draft, stored: { stem: stemOf(page.stem), raw: '', sha: '' } }))
    }

    return (await files.list()).map((stored) => {
      const draft = pageDraftFromFile(stored.stem, stored.raw)
      return { stem: stored.stem, title: draft.title, isDraft: draft.isDraft, stored }
    })
  }

  /** `null` if the page does not exist. */
  async function loadPage(stem: string): Promise<{ draft: PageDraft, stored: StoredFile } | null> {
    if (!files.canSave.value) {
      const page = await queryCollection('pages').where('stem', '=', `${PAGES_DIR}/${stem}`).select('title', 'description', 'draft', 'rawbody').first()
      if (!page) return null
      const draft: PageDraft = {
        slug: stem,
        title: page.title ?? '',
        description: page.description ?? '',
        isDraft: page.draft,
        markdown: stripFrontmatter(page.rawbody ?? '')
      }
      return { draft, stored: { stem, raw: '', sha: '' } }
    }

    const stored = await files.load(stem)
    return stored && { draft: pageDraftFromFile(stem, stored.raw), stored }
  }

  /**
   * Writes the draft as a commit. `stored` is the loaded version, `null` for
   * a new page. If the slug changed, the file moves: the new one is created,
   * after that the old one disappears.
   */
  async function savePage(draft: PageDraft, stored: StoredFile | null): Promise<StoredFile> {
    return await files.write(draft.slug, serializePageFile(draft, stored?.raw), stored, {
      created: blogText('editor.commit.pageCreated', { title: draft.title }),
      changed: blogText('editor.commit.pageChanged', { title: draft.title }),
      oldFileRemoved: blogText('editor.commit.oldFileRemoved', { title: draft.title }),
      exists: t('editor.page.errors.exists'),
      oldFileNotRemoved: file => t('editor.page.errors.oldFileNotRemoved', { file })
    })
  }

  /** Removes the file of the page as a commit. */
  async function deletePage(stored: StoredFile, title: string): Promise<void> {
    await files.remove(stored, blogText('editor.commit.pageDeleted', { title }))
  }

  return { canSave: files.canSave, listPages, loadPage, savePage, deletePage }
}
