<script setup lang="ts">
import type { PostsCollectionItem } from '@nuxt/content'

defineProps<{
  older?: PostsCollectionItem
  newer?: PostsCollectionItem
}>()
</script>

<template>
  <nav
    class="mb-2.5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-xs text-muted"
    :aria-label="$t('pager.label')"
  >
    <NuxtLink
      v-if="older"
      :to="postPath(older)"
      class="hover:text-link"
    >« {{ older.title }}</NuxtLink>
    <NuxtLink
      v-if="newer"
      :to="postPath(newer)"
      class="ml-auto text-right hover:text-link"
    >{{ newer.title }} »</NuxtLink>
  </nav>
</template>
