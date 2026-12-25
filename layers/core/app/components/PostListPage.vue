<script setup lang="ts">
const props = defineProps<{
  page: number
}>()

const { t } = useI18n()
const settings = await useBlogSettings()
const list = await usePostListPage(props.page, settings.value.postsPerPage)

// The slider is on the home page only, so only that page loads its posts.
const featured = props.page === 1 ? await useFeaturedPosts() : undefined

if (props.page > pageCount(list.value.total, settings.value.postsPerPage)) {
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
      v-if="featured?.length"
      :posts="featured"
    />
    <PostList
      :posts="list.posts"
      :page="page"
      :per-page="settings.postsPerPage"
      :total="list.total"
      :page-to="listPath"
    />
  </div>
</template>
