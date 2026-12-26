<script setup lang="ts">
// The search window of the site. `UContentSearchButton` opens it, and so does
// the keyboard shortcut. It searches the whole text of the posts and pages
// (usePagefind); the index is loaded in pieces with the first search, so a
// visitor who never searches loads nothing for it.
const { t } = useI18n()
const { search, unavailable } = usePagefind()

const term = ref('')
const hits = shallowRef<SearchHit[]>([])
const loading = ref(false)

watch(term, async (value) => {
  const wanted = value.trim()
  if (!wanted) {
    hits.value = []
    loading.value = false
    return
  }
  loading.value = true
  const found = await search(wanted)
  // A newer search is under way: it will fill the list.
  if (found === null) return
  hits.value = found
  loading.value = false
})

// The hits are final as they come: the window must not filter them again.
const groups = computed(() => [{
  id: 'pages',
  label: t('search.posts'),
  ignoreFilter: true,
  items: unavailable.value
    ? [{ id: 'unavailable', label: t('search.unavailable'), disabled: true }]
    : hits.value.map(hit => ({ id: hit.url, label: hit.title, suffix: hit.excerpt, to: hit.url }))
}])
</script>

<template>
  <LazyUContentSearch
    v-model:search-term="term"
    :groups="groups"
    :loading="loading"
    :color-mode="false"
    :placeholder="t('search.placeholder')"
    :title="t('search.title')"
    :description="t('search.label')"
  />
</template>
