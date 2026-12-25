<script setup lang="ts">
const props = defineProps<{
  page: number
}>()

const { t } = useI18n()
const posts = await usePosts()
const settings = await useBlogSettings()

const listed = computed(() => sortForList(posts.value))
const featured = computed(() => posts.value.filter(post => post.featured))

if (props.page > pageCount(listed.value.length, settings.value.postsPerPage)) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}

useSeoMeta({
  title: props.page > 1 ? `${t('list.pageTitle', { page: props.page })} – ${settings.value.title}` : settings.value.title,
  description: settings.value.tagline
})
</script>

<template>
  <div>
    <FeaturedSlider
      v-if="page === 1 && featured.length"
      :posts="featured"
    />
    <PostList
      :posts="listed"
      :page="page"
      :per-page="settings.postsPerPage"
      :page-to="listPath"
    />
  </div>
</template>
