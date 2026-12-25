<script setup lang="ts">
import type { SplitterItem } from '@nuxt/ui'
import { useEventListener, useMediaQuery } from '@vueuse/core'
import type { StoredPost } from '../../../composables/usePostStore'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const toast = useToast()
const store = usePostStore()
const { t } = useI18n()

const stemParam = String(route.params.stem)
const isNew = stemParam === 'new'

const { data: loaded, error: loadError } = await useAsyncData(`admin-post-${stemParam}`, async () => {
  if (!isNew) return { post: await store.loadPost(stemParam), nextPostId: 0 }
  // A new post gets the next free number.
  const posts = await store.listPosts()
  return { post: null, nextPostId: Math.max(0, ...posts.map(post => post.postId)) + 1 }
})

if (loadError.value) {
  throw createError({ statusCode: 502, statusMessage: t('editor.post.notLoadable'), message: loadError.value.message, fatal: true })
}
if (!isNew && !loaded.value?.post) {
  throw createError({ statusCode: 404, statusMessage: t('editor.post.notFound'), fatal: true })
}

const draft = ref<PostDraft>(
  loaded.value?.post?.draft ?? emptyDraft(loaded.value?.nextPostId ?? 1, new Date().toISOString().slice(0, 10))
)
// The version the draft is based on; `null` as long as the post is new.
const stored = ref<StoredPost | null>(loaded.value?.post?.stored ?? null)

// Unsaved is whatever differs from the state last loaded or saved.
const savedState = ref(JSON.stringify(draft.value))
const dirty = computed(() => JSON.stringify(draft.value) !== savedState.value)

const saving = ref(false)
const problemTexts = computed<Record<DraftProblem, string>>(() => ({
  title: t('editor.post.problems.title'),
  date: t('editor.post.problems.date'),
  slug: t('editor.post.problems.slug'),
  postId: t('editor.post.problems.postId')
}))
const problem = computed(() => {
  const found = draftProblem(draft.value)
  return found && problemTexts.value[found]
})
const saveHint = computed(() => {
  if (!store.canSave.value) return t('editor.post.saveHints.noRepository')
  if (problem.value) return problem.value
  if (!dirty.value) return t('editor.post.saveHints.clean')
  return t('editor.post.saveHints.commit')
})

async function save() {
  if (saving.value || !store.canSave.value || problem.value || !dirty.value) return
  saving.value = true
  // What is typed while saving counts as unsaved again afterwards.
  const snapshot: PostDraft = JSON.parse(JSON.stringify(draft.value))
  try {
    const result = await store.savePost(snapshot, stored.value)
    const stemChanged = stored.value?.stem !== result.stem
    stored.value = result
    savedState.value = JSON.stringify(snapshot)
    toast.add({ title: t('editor.post.saved'), description: t('editor.post.savedDescription'), color: 'success', icon: 'i-lucide-check' })
    // The address of the editor follows the file name, without reloading the post.
    if (stemChanged) window.history.replaceState(window.history.state, '', `/admin/post/${result.stem}`)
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

// From this window width on both columns stand side by side and can be
// resized against each other; below it only one fits, with a switch in the header.
const isWide = useMediaQuery('(min-width: 64rem)')
const pane = ref<'edit' | 'preview'>('edit')

// Minimum width per column in pixels: on the left the form stays readable in
// two columns, on the right the phone preview (375 px plus padding) fits
// without being scaled down.
const COLUMN_MIN_WIDTH = 420
const columns: SplitterItem[] = [
  { slot: 'edit', sizeUnit: 'px', minSize: COLUMN_MIN_WIDTH },
  { slot: 'preview', sizeUnit: 'px', minSize: COLUMN_MIN_WIDTH }
]
const dragging = ref(false)

useSeoMeta({ title: () => t('editor.pageTitle', { title: draft.value.title || t('editor.common.newPost') }), robots: 'noindex' })
</script>

<template>
  <div class="flex h-screen flex-col">
    <header class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-default px-3 py-2">
      <UButton
        to="/admin"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        size="sm"
      >
        {{ t('editor.common.posts') }}
      </UButton>

      <h1 class="min-w-0 flex-1 truncate font-semibold">
        {{ draft.title || t('editor.common.newPost') }}
        <span
          v-if="dirty"
          class="ml-1 font-normal text-muted"
        >· {{ t('editor.post.unsaved') }}</span>
      </h1>

      <UFieldGroup
        v-if="!isWide"
        size="sm"
      >
        <UButton
          color="neutral"
          :variant="pane === 'edit' ? 'solid' : 'outline'"
          @click="pane = 'edit'"
        >
          {{ t('editor.common.edit') }}
        </UButton>
        <UButton
          color="neutral"
          :variant="pane === 'preview' ? 'solid' : 'outline'"
          @click="pane = 'preview'"
        >
          {{ t('editor.common.preview') }}
        </UButton>
      </UFieldGroup>

      <EditorAccount />

      <UTooltip :text="saveHint">
        <span>
          <UButton
            icon="i-lucide-save"
            size="sm"
            :loading="saving"
            :disabled="!store.canSave.value || Boolean(problem) || !dirty"
            @click="save"
          >
            {{ t('editor.common.save') }}
          </UButton>
        </span>
      </UTooltip>
    </header>

    <USplitter
      v-if="isWide"
      :items="columns"
      auto-save-id="blog-editor-columns"
      class="min-h-0 flex-1"
      :ui="{ panel: 'min-h-0', handle: 'border-x border-default bg-elevated hover:bg-accented data-[state=drag]:bg-accented' }"
      @dragging="(_index: number, active: boolean) => dragging = active"
    >
      <template #edit>
        <PostEditColumn
          v-model="draft"
          :is-new="!stored"
        />
      </template>
      <template #preview>
        <PreviewColumn
          :draft="draft"
          :inert="dragging"
        />
      </template>
    </USplitter>

    <div
      v-else
      class="flex min-h-0 flex-1"
    >
      <PostEditColumn
        v-show="pane === 'edit'"
        v-model="draft"
        :is-new="!stored"
      />
      <PreviewColumn
        v-show="pane === 'preview'"
        :draft="draft"
      />
    </div>
  </div>
</template>
