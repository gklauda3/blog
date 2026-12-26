<script setup lang="ts">
import type { PagesCollectionItem } from '@nuxt/content'

// A static page in the layout of the blog. Shared by the public page and the
// preview of the editor, so that both always look the same.
defineProps<{
  page: Pick<PagesCollectionItem, 'title' | 'body'>
}>()
</script>

<template>
  <!-- Read by the search index, like the single view of a post. -->
  <article
    data-pagefind-body
    data-pagefind-meta="kind[data-kind]"
    data-kind="page"
    class="border border-line bg-surface px-2.5 pt-4 pb-2.5 sm:px-5"
  >
    <h1 class="font-heading text-title text-link">
      {{ page.title }}
    </h1>
    <div class="prose-body mt-3">
      <ContentRenderer
        :value="page"
        :prose="false"
        :components="contentComponents"
      />
    </div>
  </article>
</template>
