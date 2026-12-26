<script setup lang="ts">
import type { PostSearchSection } from '../composables/usePostStore'

// The search window of the administration: the whole text of posts and
// pages. A hit opens it for editing. `UContentSearchButton` opens the window,
// and so does the keyboard shortcut, on every screen.
//
// Two sources, because neither has everything:
// - what is published is searched in the index of the public site
//   (usePagefind), which every publication rewrites. This instance is built
//   far less often and would search an old text.
// - drafts have no page on the public site. Their text comes from the build
//   of this instance, and posts added since from the repository.
//
// Without an index of the public site (no address in the settings, the
// development server) the second source covers all posts.
const { t } = useI18n()
const { open } = useContentSearch()
const store = usePostStore()
const settings = await useBlogSettings()
const { search, ready } = usePagefind(() => settings.value.url || undefined)

const sections = shallowRef<PostSearchSection[]>([])
const hasIndex = ref(false)
const loading = ref(false)
let requested = false

watch(open, async (isOpen) => {
  if (!isOpen || requested) return
  requested = true
  loading.value = true
  try {
    hasIndex.value = await ready()
    sections.value = await store.searchSections(hasIndex.value)
  } catch {
    // Without the text the window stays empty; the next opening tries again.
    requested = false
  } finally {
    loading.value = false
  }
}, { immediate: true })

const term = ref('')
const hits = shallowRef<SearchHit[]>([])
const searching = ref(false)

watch([term, hasIndex], async ([value, indexed]) => {
  const wanted = value.trim()
  if (!wanted || !indexed) {
    hits.value = []
    searching.value = false
    return
  }
  searching.value = true
  const found = await search(wanted)
  // A newer search is under way: it will fill the list.
  if (found === null) return
  hits.value = found
  searching.value = false
})

// A hit names the page on the public site; edited is the file behind it.
function editorPath(hit: SearchHit): string | undefined {
  if (hit.kind === 'page') {
    const slug = hit.url.split('/').filter(Boolean).pop()
    return slug ? `/admin/page/${slug}` : undefined
  }
  const stem = hit.stem?.split('/').pop()
  return stem ? `/admin/post/${stem}` : undefined
}

const groups = computed(() => [
  {
    id: 'published',
    label: t('editor.posts.searchPublished'),
    // The hits are final as they come: the window must not filter them again.
    ignoreFilter: true,
    items: hits.value.flatMap((hit) => {
      const to = editorPath(hit)
      return to ? [{ id: hit.url, label: hit.title, suffix: hit.excerpt, icon: hit.kind === 'page' ? 'i-lucide-file' : 'i-lucide-file-text', to }] : []
    })
  },
  {
    id: 'sections',
    label: hasIndex.value ? t('editor.posts.searchDrafts') : t('editor.common.posts'),
    items: sections.value.map(section => ({
      id: section.id,
      label: section.heading ? `${section.title} › ${section.heading}` : section.title,
      suffix: section.text,
      icon: 'i-lucide-file-pen-line',
      to: `/admin/post/${section.stem}`
    }))
  }
])
</script>

<template>
  <LazyUContentSearch
    v-model:search-term="term"
    :groups="groups"
    :loading="loading || searching"
    :color-mode="false"
    :placeholder="t('editor.posts.search')"
    :title="t('editor.posts.search')"
    :description="t('editor.posts.searchHint')"
  />
</template>
