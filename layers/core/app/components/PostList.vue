<script setup lang="ts">
import type { PostCardItem } from '../composables/usePosts'

defineProps<{
  // The posts of this page only; `total` counts the whole list.
  posts: PostCardItem[]
  page: number
  perPage: number
  total: number
  // Address of a list page; the pagination consists of real links so that
  // every page is built statically.
  pageTo: (page: number) => string
}>()
</script>

<template>
  <div>
    <PostCard
      v-for="(post, index) in posts"
      :key="post.postId"
      :post="post"
      :lead="index === 0"
    />

    <p
      v-if="!posts.length"
      class="border border-line bg-surface p-5"
    >
      {{ $t('list.empty') }}
    </p>

    <UPagination
      v-if="total > perPage"
      :page="page"
      :total="total"
      :items-per-page="perPage"
      :to="pageTo"
      size="xs"
      color="neutral"
      variant="outline"
      active-color="neutral"
      active-variant="solid"
      show-edges
      class="mt-4 flex justify-center"
    />
  </div>
</template>
