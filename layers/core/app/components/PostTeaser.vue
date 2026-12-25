<script setup lang="ts">
import type { PostLink } from '../../shared/utils/postIndex'

// A post without its text: title, date and short description. Used where a
// list comes from the light index (the search results).
defineProps<{
  post: PostLink & { date: string, description?: string }
}>()

const language = useBlogLanguage()
</script>

<template>
  <article class="mb-2.5 border border-line bg-surface px-2.5 pt-4 pb-2.5 sm:px-5">
    <h2 class="font-heading text-title text-link">
      <NuxtLink
        :to="postPath(post)"
        class="hover:underline"
      >
        {{ post.title }}
      </NuxtLink>
    </h2>

    <p class="mt-0.5">
      <time
        :datetime="post.date"
        class="border-b border-dotted border-ink/60 text-meta"
      >{{ formatPostDate(post.date, language) }}</time>
    </p>

    <p
      v-if="post.description"
      class="prose-body mt-3"
    >
      {{ post.description }}
    </p>
  </article>
</template>
