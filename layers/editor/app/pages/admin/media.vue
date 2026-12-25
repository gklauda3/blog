<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { t } = useI18n()

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.mediaLibrary') }), robots: 'noindex' })
</script>

<template>
  <div class="flex h-screen flex-col">
    <header class="flex flex-wrap items-center gap-3 border-b border-default px-3 py-2">
      <UButton
        to="/admin"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        size="sm"
      >
        {{ t('editor.common.posts') }}
      </UButton>
      <h1 class="flex-1 font-semibold">
        {{ t('editor.common.mediaLibrary') }}
      </h1>
      <EditorAccount />
    </header>

    <MediaLibrary />
  </div>
</template>
