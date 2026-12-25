<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()

// Page 1 has the address without `/page/1`.
const page = pageParam(route.params.page, 2)

if (!page) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}
</script>

<template>
  <TermPage
    v-if="page"
    kind="category"
    :slug="String(route.params.slug)"
    :page="page"
  />
</template>
