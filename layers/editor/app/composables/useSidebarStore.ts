import type { StoredFile } from './useContentFiles'

/** A sidebar box in the editor. `stored` is `null` as long as the box is new and not saved. */
export interface SidebarBoxEntry {
  // Stable key for the list, also for boxes that have no file yet.
  key: string
  // The box as the form shows it. Its `order` is the one in the file; the
  // position on the screen is the place in the list.
  draft: SidebarBoxDraft
  stored: StoredFile | null
  // Fingerprint of the fields as last loaded or saved, see `boxFingerprint`.
  saved: string
}

/** The fields of a box that its own Save writes. The order is saved separately, for all boxes at once. */
export function boxFingerprint(draft: SidebarBoxDraft): string {
  return JSON.stringify({ ...draft, order: 0 })
}

/**
 * Where the editor reads the sidebar boxes from and where it writes them to:
 * the repository if one is configured, otherwise the build (view only).
 */
export function useSidebarStore() {
  const files = useContentFiles(SIDEBAR_DIR)
  const { target, client } = useContentRepo()
  const blogText = useBlogText()

  /** What a commit message calls a box: its heading, or its file name without one. */
  const nameOf = (draft: SidebarBoxDraft, stem: string) => draft.heading || stem

  /** All boxes in their order; boxes with the same `order` by file name. */
  async function listBoxes(): Promise<SidebarBoxEntry[]> {
    let entries: SidebarBoxEntry[]
    if (!files.canSave.value) {
      const boxes = await queryCollection('sidebar').select('stem', 'kind', 'order', 'visible', 'heading', 'url', 'rawbody').all()
      entries = boxes.map((box) => {
        const stem = box.stem.replace(`${SIDEBAR_DIR}/`, '')
        const draft: SidebarBoxDraft = {
          kind: box.kind,
          order: box.order,
          visible: box.visible,
          heading: box.heading ?? '',
          url: box.url ?? '',
          markdown: stripFrontmatter(box.rawbody ?? '').trimEnd()
        }
        return { key: stem, draft, stored: { stem, raw: '', sha: '' }, saved: boxFingerprint(draft) }
      })
    } else {
      entries = (await files.list()).map((stored) => {
        const draft = boxDraftFromFile(stored.raw)
        return { key: stored.stem, draft, stored, saved: boxFingerprint(draft) }
      })
    }
    return entries.sort((a, b) => a.draft.order - b.draft.order || a.key.localeCompare(b.key))
  }

  /**
   * Writes one box as a commit. A new box (`stored` is `null`) gets the next
   * free file name; `takenStems` are the names of the existing files.
   */
  async function saveBox(draft: SidebarBoxDraft, stored: StoredFile | null, takenStems: readonly string[]): Promise<StoredFile> {
    if (stored) {
      return await files.update(stored, serializeBoxFile(draft, stored.raw), blogText('editor.commit.boxChanged', { name: nameOf(draft, stored.stem) }))
    }
    const stem = freeBoxStem(draft, takenStems)
    const raw = serializeBoxFile(draft)
    const sha = await files.guard(() => client().putFile(target.value, files.filePath(stem), raw, blogText('editor.commit.boxCreated', { name: nameOf(draft, stem) })))
    return { stem, raw, sha }
  }

  /** Removes the file of the box as a commit. */
  async function deleteBox(draft: SidebarBoxDraft, stored: StoredFile): Promise<void> {
    await files.remove(stored, blogText('editor.commit.boxDeleted', { name: nameOf(draft, stored.stem) }))
  }

  /**
   * Writes a new order as ONE commit: the `order` field of every file whose
   * position changed, nothing else. Returns the new versions of those files.
   */
  async function saveOrder(changes: Array<{ stored: StoredFile, order: number }>): Promise<StoredFile[]> {
    const next = changes.map(change => ({ stem: change.stored.stem, raw: setBoxOrder(change.stored.raw, change.order), expectedSha: change.stored.sha }))
    const shas = await files.guard(() => client().commitFiles(
      target.value,
      next.map(file => ({ path: files.filePath(file.stem), text: file.raw, expectedSha: file.expectedSha })),
      blogText('editor.commit.sidebarReordered')
    ))
    return next.map(file => ({ stem: file.stem, raw: file.raw, sha: shas.get(files.filePath(file.stem)) ?? '' }))
  }

  return { canSave: files.canSave, listBoxes, saveBox, deleteBox, saveOrder }
}
