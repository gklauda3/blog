<script setup lang="ts">
import type { SearchEntry } from '../composables/usePosts'

// The search window of the site. `UContentSearchButton` opens it, and so does
// the keyboard shortcut. The index of the posts is fetched when the window is
// first opened, so a visitor who never searches loads nothing for it.
const { t } = useI18n()
const { open } = useContentSearch()

const entries = ref<SearchEntry[]>([])
const loading = ref(false)
let requested = false

watch(open, async (isOpen) => {
  if (!isOpen || requested) return
  requested = true
  loading.value = true
  try {
    entries.value = await $fetch<SearchEntry[]>('/search-index.json')
  } catch {
    // Without the index the window stays empty; the next opening tries again.
    requested = false
  } finally {
    loading.value = false
  }
}, { immediate: true })

// Title and description are searched; categories and tags follow the
// description so that a post is also found by them.
const groups = computed(() => [{
  id: 'posts',
  label: t('search.posts'),
  items: entries.value.map(post => ({
    id: String(post.postId),
    label: post.title,
    suffix: [post.description, ...(post.categories ?? []), ...(post.tags ?? [])].filter(Boolean).join(' · '),
    to: postPath(post)
  }))
}])
</script>

<template>
  <LazyUContentSearch
    :groups="groups"
    :loading="loading"
    :color-mode="false"
    :placeholder="t('search.placeholder')"
    :title="t('search.title')"
    :description="t('search.label')"
  />
</template>
