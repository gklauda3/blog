<script setup lang="ts">
const { locale } = useI18n()

// The icon of the site belongs to every page, the editor included.
const settings = await useBlogSettings()

useHead({
  htmlAttrs: { lang: locale },
  link: () => siteIconLinks(settings.value.icon)
})
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
