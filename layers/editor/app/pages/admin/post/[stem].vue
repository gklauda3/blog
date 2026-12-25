<script setup lang="ts">
import type { StoredPost } from '../../../composables/usePostStore'

definePageMeta({ layout: 'admin' })

const route = useRoute()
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

const problemTexts = computed<Record<DraftProblem, string>>(() => ({
  title: t('editor.post.problems.title'),
  date: t('editor.post.problems.date'),
  slug: t('editor.post.problems.slug'),
  postId: t('editor.post.problems.postId')
}))
const problem = computed(() => draftProblem(draft.value))

const { dirty, saving, saveHint, saveDisabled, save } = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => problem.value && problemTexts.value[problem.value],
  async save(snapshot) {
    const result = await store.savePost(snapshot, stored.value)
    const stemChanged = stored.value?.stem !== result.stem
    stored.value = result
    // The address of the editor follows the file name, without reloading the post.
    if (stemChanged) window.history.replaceState(window.history.state, '', `/admin/post/${result.stem}`)
  }
})

const titleForLabels = computed(() => draft.value.title || t('editor.common.newPost'))

useSeoMeta({ title: () => t('editor.pageTitle', { title: titleForLabels.value }), robots: 'noindex' })
</script>

<template>
  <EditorScreen
    :title="titleForLabels"
    :dirty="dirty"
    :saving="saving"
    :save-hint="saveHint"
    :save-disabled="saveDisabled"
    @save="save"
  >
    <template #actions>
      <!-- Where WordPress has "Stick to the top of the blog": next to Save.
           Both only change the draft; Save writes them with everything else. -->
      <UTooltip
        v-if="draft.featured && !draft.featuredImage"
        :text="t('editor.flags.noSliderImageHint')"
      >
        <!-- Narrow headers only have room for the icon; the text stays
             available to screen readers and in the tooltip. -->
        <UBadge
          color="warning"
          variant="subtle"
          icon="i-lucide-image-off"
          role="status"
          tabindex="0"
        >
          <span class="sr-only xl:not-sr-only">{{ t('editor.flags.noSliderImage') }}</span>
        </UBadge>
      </UTooltip>
      <PostFlagToggle
        flag="featured"
        :pressed="draft.featured"
        :post-title="titleForLabels"
        @toggle="draft.featured = $event"
      />
      <PostFlagToggle
        flag="pinned"
        :pressed="draft.pinned"
        :post-title="titleForLabels"
        @toggle="draft.pinned = $event"
      />
    </template>

    <template #edit>
      <!-- A new post would otherwise open with complaints about fields nobody
           has had the chance to fill yet. -->
      <PostEditColumn
        v-model="draft"
        :is-new="!stored"
        :problem="dirty ? problem : undefined"
      />
    </template>

    <template #preview="{ inert }">
      <PreviewColumn
        :subject="{ kind: 'post', draft }"
        :inert="inert"
      />
    </template>
  </EditorScreen>
</template>
