<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const settings = await useBlogSettings()

// The page is built statically without a search term; searching happens in
// the browser, on a light index that only this page loads. The index holds
// title, description, date, address, categories and tags of every post, so
// the search covers titles, descriptions, categories and tags, NOT the full
// text of the posts.
const index = await useSearchIndex()

const term = computed(() => (typeof route.query.q === 'string' ? route.query.q : '').trim())
const matching = computed(() => searchPosts(index.value, term.value))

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
      <!-- The results come from the index: title, date and description,
           without the excerpt a list page shows. -->
      <PostTeaser
        v-for="post in matching"
        :key="post.postId"
        :post="post"
      />
      <p
        v-if="!matching.length"
        class="border border-line bg-surface p-5"
      >
        {{ $t('list.empty') }}
      </p>
    </ClientOnly>
  </div>
</template>
