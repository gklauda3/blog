<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const posts = await usePosts()
const settings = await useBlogSettings()

// The page is built statically without a search term; searching happens in the browser.
const term = computed(() => (typeof route.query.q === 'string' ? route.query.q : '').trim().toLowerCase())

const matching = computed(() => {
  if (!term.value) return []
  return posts.value.filter(post =>
    [post.title, post.description, ...post.categories, ...post.tags]
      .some(text => text?.toLowerCase().includes(term.value))
  )
})

useSeoMeta({
  title: () => `${t('search.title')} – ${settings.value.title}`
})
</script>

<template>
  <div>
    <h1 class="mb-2.5 font-heading text-title">
      <span class="text-muted">{{ $t('search.title') }}:</span> {{ term || '…' }}
    </h1>
    <ClientOnly>
      <PostList
        :posts="matching"
        :page="1"
        :per-page="Math.max(matching.length, 1)"
        :page-to="() => ''"
      />
    </ClientOnly>
  </div>
</template>
