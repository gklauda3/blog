<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const settings = await useBlogSettings()

// The number in the address decides; the slug is there for readers.
const postId = pageParam(route.params.id, 0)
const data = postId === undefined || String(postId) !== route.params.id ? undefined : await usePostPage(postId)

if (!data?.value) {
  throw createError({ statusCode: 404, statusMessage: t('error.postNotFound'), fatal: true })
}

useSeoMeta({
  title: () => `${data.value?.post.title} – ${settings.value.title}`,
  description: () => data.value?.post.description
})
</script>

<template>
  <div v-if="data">
    <PostPager
      :older="data.older"
      :newer="data.newer"
    />
    <PostCard
      :post="data.post"
      full
    />
  </div>
</template>
