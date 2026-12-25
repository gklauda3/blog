<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const page = Number(route.params.page)

if (!Number.isInteger(page) || page < 2) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}
</script>

<template>
  <PostListPage :page="page" />
</template>
