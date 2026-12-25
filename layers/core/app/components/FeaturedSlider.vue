<script setup lang="ts">
import type { PostsCollectionItem } from '@nuxt/content'

defineProps<{
  posts: PostsCollectionItem[]
}>()
</script>

<template>
  <UCarousel
    v-slot="{ item }"
    :items="posts"
    loop
    dots
    :autoplay="{ delay: 7000 }"
    :ui="{ dot: 'bg-ink/25 data-[state=active]:bg-ink' }"
    class="mb-10"
  >
    <NuxtLink
      :to="postPath(item)"
      class="relative block aspect-[11/5] bg-bar bg-cover bg-center"
      :style="item.featuredImage || item.image ? { backgroundImage: `url(${item.featuredImage || item.image})` } : undefined"
    >
      <span class="absolute inset-x-0 bottom-0 block bg-black/80 px-2.5 py-1.5 text-white">
        <span class="block text-lg leading-snug font-bold">{{ item.title }}</span>
        <span class="line-clamp-2 text-sm leading-snug max-sm:hidden">{{ item.description }}</span>
      </span>
    </NuxtLink>
  </UCarousel>
</template>
