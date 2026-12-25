<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()

// Page 1 is the home page.
const page = pageParam(route.params.page, 2)

if (!page) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}
</script>

<template>
  <PostListPage
    v-if="page"
    :page="page"
  />
</template>
