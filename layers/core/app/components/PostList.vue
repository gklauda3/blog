<script setup lang="ts">
import type { PostsCollectionItem } from '@nuxt/content'

const props = defineProps<{
  posts: PostsCollectionItem[]
  page: number
  perPage: number
  // Address of a list page; the pagination consists of real links so that
  // every page is built statically.
  pageTo: (page: number) => string
}>()

const visiblePosts = computed(() => pageSlice(props.posts, props.page, props.perPage))
</script>

<template>
  <div>
    <PostCard
      v-for="post in visiblePosts"
      :key="post.postId"
      :post="post"
    />

    <p
      v-if="!posts.length"
      class="border border-line bg-surface p-5"
    >
      {{ $t('list.empty') }}
    </p>

    <UPagination
      v-if="posts.length > perPage"
      :page="page"
      :total="posts.length"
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
