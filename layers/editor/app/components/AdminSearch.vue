<script setup lang="ts">
import type { PostSearchSection } from '../composables/usePostStore'

// The search window of the administration: the whole text of the posts,
// drafts included. A hit opens the post for editing. `UContentSearchButton`
// opens it, and so does the keyboard shortcut, on every screen.
//
// The text comes from the build of this instance and is fetched when the
// window is first opened: nobody who does not search loads it.
const { t } = useI18n()
const { open } = useContentSearch()
const store = usePostStore()

const sections = shallowRef<PostSearchSection[]>([])
const loading = ref(false)
let requested = false

watch(open, async (isOpen) => {
  if (!isOpen || requested) return
  requested = true
  loading.value = true
  try {
    sections.value = await store.searchSections()
  } catch {
    // Without the text the window stays empty; the next opening tries again.
    requested = false
  } finally {
    loading.value = false
  }
}, { immediate: true })

const groups = computed(() => [{
  id: 'posts',
  label: t('editor.common.posts'),
  items: sections.value.map(section => ({
    id: section.id,
    label: section.heading ? `${section.title} › ${section.heading}` : section.title,
    suffix: section.text,
    icon: 'i-lucide-file-text',
    to: `/admin/post/${section.stem}`
  }))
}])
</script>

<template>
  <LazyUContentSearch
    :groups="groups"
    :loading="loading"
    :color-mode="false"
    :placeholder="t('editor.posts.search')"
    :title="t('editor.posts.search')"
    :description="t('editor.posts.searchHint')"
  />
</template>
