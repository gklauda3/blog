<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { PostEntry, PostFlag, PostSummary } from '../../composables/usePostStore'

definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const language = useInterfaceLanguage()
const toast = useToast()

const store = usePostStore()
// The names of all posts come in one request and without waiting for it:
// the page is there at once. The content is read for the page shown only;
// a blog with a thousand posts would otherwise load for a minute.
const PAGE_SIZE = 25
const { data: entries, error: listError, status } = useLazyAsyncData('admin-post-entries', () => store.listEntries(), { default: () => [] as PostEntry[] })

// What has been read so far, by file name: the star, the pin and deleting change it in place.
const posts = reactive(new Map<string, PostSummary>())

const search = ref('')
const page = ref(1)
const term = computed(() => search.value.trim().toLocaleLowerCase(language.value))

// Titles and categories of all posts, fetched with the first search.
const searchTexts = shallowRef<Map<string, string>>()
const searchError = ref<Error>()
watch(term, async (value) => {
  page.value = 1
  if (!value || searchTexts.value) return
  try {
    searchTexts.value = await store.searchTexts(entries.value)
  } catch (error) {
    searchError.value = error instanceof Error ? error : new Error(String(error))
  }
})

const matching = computed(() => {
  if (!term.value) return entries.value
  const texts = searchTexts.value
  if (!texts) return []
  const matches = (text: string) => text.toLocaleLowerCase(language.value).includes(term.value)
  return entries.value.filter((entry) => {
    const read = posts.get(entry.stem)
    return matches(read ? [read.title, ...read.categories].join('\n') : texts.get(entry.stem) ?? '') || entry.stem.includes(term.value)
  })
})
const pageEntries = computed(() => matching.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

const reading = ref(false)
const readError = ref<Error>()
let readRun = 0
watch(pageEntries, async (shown) => {
  const missing = shown.filter(entry => !posts.has(entry.stem))
  const run = ++readRun
  if (!missing.length) {
    reading.value = false
    return
  }
  reading.value = true
  try {
    for (const post of await store.loadSummaries(missing)) posts.set(post.stem, post)
    readError.value = undefined
  } catch (error) {
    readError.value = error instanceof Error ? error : new Error(String(error))
  } finally {
    if (run === readRun) reading.value = false
  }
}, { immediate: true })

const error = computed(() => listError.value ?? readError.value ?? searchError.value)
const loading = computed(() => status.value === 'pending' || reading.value || (!!term.value && !searchTexts.value && !searchError.value))

// Newest first, as "All posts" in WordPress; a pinned post keeps its place by date here.
const visible = computed(() => sortByDate(pageEntries.value.flatMap(entry => posts.get(entry.stem) ?? [])))

const columns = computed<TableColumn<PostSummary>[]>(() => [
  { id: 'flags', header: t('editor.posts.columns.flags'), meta: { class: { th: 'w-0', td: 'w-0' } } },
  { id: 'title', header: t('editor.post.fields.title'), meta: { class: { td: 'whitespace-normal' } } },
  { id: 'categories', header: t('editor.post.fields.categories'), meta: { class: { td: 'whitespace-normal' } } },
  { id: 'date', header: t('editor.post.fields.date') },
  { id: 'actions', header: t('editor.common.actions'), meta: { class: { th: 'text-end' } } }
])

const readOnlyHint = computed(() => store.canSave.value ? undefined : t('editor.post.saveHints.noRepository'))
const nameOf = (post: PostSummary) => post.title || post.stem

function errorToast(title: string, error: unknown) {
  toast.add({
    title,
    description: error instanceof Error ? error.message : t('editor.common.unknownError'),
    color: 'error',
    icon: 'i-lucide-triangle-alert',
    duration: 0
  })
}

// The switch a row is busy writing, as `<stem>:<flag>`.
const switching = ref(new Set<string>())

/**
 * The star and the pin save at once, as one commit each. The row shows the
 * new state immediately and goes back to the old one if the save fails.
 */
async function setFlag(post: PostSummary, flag: PostFlag, value: boolean) {
  const key = `${post.stem}:${flag}`
  if (switching.value.has(key) || !store.canSave.value) return
  // One write per file at a time: the second would be based on a version
  // that the first is just replacing, and GitHub would reject it.
  if ([...switching.value].some(entry => entry.startsWith(`${post.stem}:`))) return
  switching.value.add(key)

  const replace = (next: PostSummary) => posts.set(post.stem, next)
  replace({ ...post, [flag]: value })
  try {
    replace(await store.setFlag(post, flag, value))
    const done: Record<PostFlag, string> = {
      featured: value ? t('editor.flags.featuredOn', { title: nameOf(post) }) : t('editor.flags.featuredOff', { title: nameOf(post) }),
      pinned: value ? t('editor.flags.pinnedOn', { title: nameOf(post) }) : t('editor.flags.pinnedOff', { title: nameOf(post) })
    }
    toast.add({ title: done[flag], description: t('editor.post.savedDescription'), color: 'success', icon: 'i-lucide-check' })
  } catch (error) {
    replace(post)
    errorToast(t('editor.post.notSaved'), error)
  } finally {
    switching.value.delete(key)
  }
}

// Deleting asks first; the dialog names the post.
const table = ref<HTMLElement>()
const deleteCandidate = ref<PostSummary>()
const deleteOpen = ref(false)
const deleting = ref(false)

function askDelete(post: PostSummary) {
  deleteCandidate.value = post
  deleteOpen.value = true
}

async function confirmDelete() {
  const post = deleteCandidate.value
  if (!post || deleting.value) return
  deleting.value = true
  const index = visible.value.findIndex(entry => entry.stem === post.stem)
  try {
    await store.deletePost(post.stored, nameOf(post))
    entries.value = entries.value.filter(entry => entry.stem !== post.stem)
    posts.delete(post.stem)
    deleteOpen.value = false
    // The toast is a live region: it also tells a screen reader that the post is gone.
    toast.add({ title: t('editor.posts.deleted', { title: nameOf(post) }), description: t('editor.post.savedDescription'), color: 'success', icon: 'i-lucide-check' })
    // The row with the focus is gone: go on at the one that took its place.
    await nextTick()
    focusAfterRemoval(table.value, '[data-row-link]', index, document.getElementById('admin-new-post'))
  } catch (error) {
    errorToast(t('editor.posts.deleteFailed'), error)
  } finally {
    deleting.value = false
  }
}

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.posts') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.common.posts')">
    <template #actions>
      <UButton
        id="admin-new-post"
        to="/admin/post/new"
        icon="i-lucide-plus"
        size="sm"
      >
        {{ t('editor.common.newPost') }}
      </UButton>
    </template>

    <ViewOnlyNotice />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('editor.posts.loadFailed')"
      :description="error.message"
    />

    <template v-else>
      <UFormField
        :label="t('editor.posts.search')"
        class="max-w-sm"
      >
        <UInput
          v-model="search"
          type="search"
          icon="i-lucide-search"
          class="w-full"
        />
      </UFormField>

      <div ref="table">
        <UTable
          :data="visible"
          :columns="columns"
          :caption="t('editor.posts.caption')"
          :loading="loading"
          :empty="loading ? t('editor.posts.loading') : search ? t('editor.posts.noMatch') : t('editor.posts.empty')"
          class="rounded-md border border-default"
        >
          <template #flags-cell="{ row }">
            <div class="flex gap-0.5">
              <PostFlagToggle
                flag="featured"
                :pressed="row.original.featured"
                :post-title="nameOf(row.original)"
                :loading="switching.has(`${row.original.stem}:featured`)"
                :disabled-hint="readOnlyHint"
                @toggle="setFlag(row.original, 'featured', $event)"
              />
              <PostFlagToggle
                flag="pinned"
                :pressed="row.original.pinned"
                :post-title="nameOf(row.original)"
                :loading="switching.has(`${row.original.stem}:pinned`)"
                :disabled-hint="readOnlyHint"
                @toggle="setFlag(row.original, 'pinned', $event)"
              />
            </div>
          </template>

          <template #title-cell="{ row }">
            <NuxtLink
              :to="`/admin/post/${row.original.stem}`"
              data-row-link
              class="font-medium text-highlighted hover:underline"
            >{{ nameOf(row.original) }}</NuxtLink>
            <UBadge
              v-if="row.original.isDraft"
              color="warning"
              variant="subtle"
              size="sm"
              class="ms-2"
            >
              {{ t('editor.post.draftBadge') }}
            </UBadge>
          </template>

          <template #categories-cell="{ row }">
            <span v-if="row.original.categories.length">{{ row.original.categories.join(', ') }}</span>
            <template v-else>
              <span aria-hidden="true">–</span>
              <span class="sr-only">{{ t('editor.posts.noCategories') }}</span>
            </template>
          </template>

          <template #date-cell="{ row }">
            <time :datetime="row.original.date">{{ formatPostDate(row.original.date, language) }}</time>
          </template>

          <template #actions-cell="{ row }">
            <RowActions
              :name="nameOf(row.original)"
              :edit-to="`/admin/post/${row.original.stem}`"
              :view-to="postPath({ postId: row.original.postId, stem: row.original.stem })"
              :delete-disabled-hint="readOnlyHint"
              @delete="askDelete(row.original)"
            />
          </template>
        </UTable>
      </div>

      <UPagination
        v-if="matching.length > PAGE_SIZE"
        v-model:page="page"
        :total="matching.length"
        :items-per-page="PAGE_SIZE"
        class="flex justify-center"
      />
    </template>

    <ConfirmDeleteModal
      v-model:open="deleteOpen"
      :title="t('editor.posts.confirmDeleteTitle')"
      :description="t('editor.posts.confirmDelete', { title: deleteCandidate ? nameOf(deleteCandidate) : '' })"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </AdminPanel>
</template>
