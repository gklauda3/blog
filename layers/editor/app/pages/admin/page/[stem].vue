<script setup lang="ts">
import type { StoredFile } from '../../../composables/useContentFiles'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const store = usePageStore()
const { t } = useI18n()

const stemParam = String(route.params.stem)
const isNew = stemParam === 'new'

// The other pages are loaded along: two pages cannot share a slug, and the
// form says so before the save fails on it.
const { data: loaded, error: loadError } = await useAsyncData(`admin-page-${stemParam}`, async () => {
  const [page, pages] = await Promise.all([isNew ? null : store.loadPage(stemParam), store.listPages()])
  return { page, slugs: pages.map(entry => entry.stem) }
})

if (loadError.value) {
  throw createError({ statusCode: 502, statusMessage: t('editor.page.notLoadable'), message: loadError.value.message, fatal: true })
}
if (!isNew && !loaded.value?.page) {
  throw createError({ statusCode: 404, statusMessage: t('editor.page.notFound'), fatal: true })
}

const draft = ref<PageDraft>(loaded.value?.page?.draft ?? emptyPageDraft())
// The version the draft is based on; `null` as long as the page is new.
const stored = ref<StoredFile | null>(loaded.value?.page?.stored ?? null)

// Slugs of all pages but this one.
const otherSlugs = computed(() => (loaded.value?.slugs ?? []).filter(slug => slug !== stored.value?.stem))

const problem = computed(() => pageDraftProblem(draft.value, otherSlugs.value))
const problemTexts = computed<Record<PageDraftProblem, string>>(() => ({
  title: t('editor.post.problems.title'),
  slug: t('editor.page.problems.slug'),
  reserved: t('editor.page.problems.reserved', { slug: draft.value.slug }),
  taken: t('editor.page.problems.taken')
}))

const { dirty, saving, saveHint, saveDisabled, save } = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => problem.value && problemTexts.value[problem.value],
  async save(snapshot) {
    // A changed slug moves the file: the store creates the new one and removes the old one.
    const result = await store.savePage(snapshot, stored.value)
    const stemChanged = stored.value?.stem !== result.stem
    stored.value = result
    // The address of the editor follows the file name, without reloading the page.
    if (stemChanged) window.history.replaceState(window.history.state, '', `/admin/page/${result.stem}`)
  }
})

const titleForLabels = computed(() => draft.value.title || t('editor.pages.new'))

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
    <template #edit>
      <!-- A new page would otherwise open with complaints about fields nobody
           has had the chance to fill yet. -->
      <PageEditColumn
        v-model="draft"
        :is-new="!stored"
        :problem="dirty ? problem : undefined"
      />
    </template>

    <template #preview="{ inert }">
      <PreviewColumn
        :subject="{ kind: 'page', draft }"
        :inert="inert"
      />
    </template>
  </EditorScreen>
</template>
