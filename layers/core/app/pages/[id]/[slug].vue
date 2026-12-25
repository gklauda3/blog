<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const posts = await usePosts()
const settings = await useBlogSettings()

const index = computed(() => posts.value.findIndex(post => String(post.postId) === route.params.id))
const post = computed(() => posts.value[index.value])

if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: t('error.postNotFound'), fatal: true })
}

// The list is sorted newest first: the older neighbour comes after.
const older = computed(() => posts.value[index.value + 1])
const newer = computed(() => index.value > 0 ? posts.value[index.value - 1] : undefined)

useSeoMeta({
  title: () => `${post.value?.title} – ${settings.value.title}`,
  description: () => post.value?.description
})
</script>

<template>
  <div v-if="post">
    <PostPager
      :older="older"
      :newer="newer"
    />
    <PostCard
      :post="post"
      full
    />
  </div>
</template>
