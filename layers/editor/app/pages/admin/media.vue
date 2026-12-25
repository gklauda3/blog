<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { t } = useI18n()

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.mediaLibrary') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel
    :title="t('editor.common.mediaLibrary')"
    flush
  >
    <MediaLibrary />
  </AdminPanel>
</template>
