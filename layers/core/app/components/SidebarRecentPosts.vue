<script setup lang="ts">
// The box is on every page: it loads only the links it shows.
const RECENT_POSTS = 5

const posts = await useRecentPosts(RECENT_POSTS)
</script>

<template>
  <ul class="space-y-1.5 text-sm leading-snug">
    <li
      v-for="post in posts"
      :key="post.postId"
    >
      <NuxtLink
        :to="postPath(post)"
        class="text-link hover:underline"
      >{{ post.title }}</NuxtLink>
    </li>
  </ul>
</template>
