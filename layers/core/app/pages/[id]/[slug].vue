<script setup lang="ts">
import { sharePosts } from '#build/share-images.mjs'

const { t } = useI18n()
const route = useRoute()
const settings = await useBlogSettings()

// The number in the address decides; the slug is there for readers.
const postId = pageParam(route.params.id, 0)
const data = postId === undefined || String(postId) !== route.params.id ? undefined : await usePostPage(postId)

if (!data?.value) {
  throw createError({ statusCode: 404, statusMessage: t('error.postNotFound'), fatal: true })
}

// The slug in the address is free, so the same post answers under many
// addresses. Its canonical address is the one its links use.
const canonical = computed(() => data?.value ? canonicalUrl(settings.value.url, postPath(data.value.post)) : undefined)
useHead({
  link: () => canonical.value ? [{ rel: 'canonical', key: 'canonical', href: canonical.value }] : []
})

useSeoMeta({
  title: () => `${data.value?.post.title} – ${settings.value.title}`,
  description: () => data.value?.post.description,
  ogUrl: () => canonical.value,
  ogType: 'article',
  ogTitle: () => data.value?.post.title,
  ogDescription: () => data.value?.post.description,
  // A post without a picture of its own keeps the one of the site.
  ...(data.value && sharePosts.has(data.value.post.postId)
    ? { ogImage: shareImageUrl(settings.value.url, data.value.post.postId), twitterCard: 'summary_large_image' as const }
    : {})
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
