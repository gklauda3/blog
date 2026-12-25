import type { Ref } from 'vue'
import { useEventListener } from '@vueuse/core'

/**
 * What the editor screens for a post and for a page share around their draft:
 * knowing whether it is unsaved, saving it on request (button or Ctrl+S) with
 * a message about the outcome, and not letting unsaved work go without a word.
 * Nothing is ever written by itself; saving is a commit.
 */
export function useDraftSession<T>(options: {
  draft: Ref<T>
  canSave: Ref<boolean>
  // The objection that keeps the draft from being saved, as a text.
  problem: () => string | undefined
  // Writes the snapshot. Throws with a message for the person at the screen.
  save: (snapshot: T) => Promise<void>
}) {
  const { t } = useI18n()
  const toast = useToast()

  // Unsaved is whatever differs from the state last loaded or saved.
  const savedState = ref(JSON.stringify(options.draft.value))
  const dirty = computed(() => JSON.stringify(options.draft.value) !== savedState.value)
  const saving = ref(false)

  const saveHint = computed(() => {
    if (!options.canSave.value) return t('editor.post.saveHints.noRepository')
    const problem = options.problem()
    if (problem) return problem
    if (!dirty.value) return t('editor.post.saveHints.clean')
    return t('editor.post.saveHints.commit')
  })
  const saveDisabled = computed(() => !options.canSave.value || Boolean(options.problem()) || !dirty.value)

  async function save() {
    if (saving.value || saveDisabled.value) return
    saving.value = true
    // What is typed while saving counts as unsaved again afterwards.
    const snapshot: T = JSON.parse(JSON.stringify(options.draft.value))
    try {
      await options.save(snapshot)
      savedState.value = JSON.stringify(snapshot)
      toast.add({ title: t('editor.post.saved'), description: t('editor.post.savedDescription'), color: 'success', icon: 'i-lucide-check' })
    } catch (error) {
      toast.add({
        title: t('editor.post.notSaved'),
        description: error instanceof Error ? error.message : t('editor.common.unknownError'),
        color: 'error',
        icon: 'i-lucide-triangle-alert',
        duration: 0
      })
    } finally {
      saving.value = false
    }
  }

  // Ctrl+S saves instead of opening the browser dialog.
  useEventListener('keydown', (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      save()
    }
  })

  // Do not lose unsaved work without a word.
  useEventListener('beforeunload', (event: BeforeUnloadEvent) => {
    if (dirty.value) event.preventDefault()
  })
  onBeforeRouteLeave(() => {
    if (dirty.value && !window.confirm(t('editor.post.confirmLeave'))) return false
  })

  return { dirty, saving, saveHint, saveDisabled, save }
}
