<script setup lang="ts">
const settings = await useBlogSettings()
</script>

<template>
  <header>
    <NuxtLink
      to="/"
      class="block bg-bar"
      :aria-label="settings.title"
    >
      <img
        v-if="settings.headerImage"
        :src="settings.headerImage"
        :alt="settings.title"
        :width="settings.headerImageWidth"
        :height="settings.headerImageHeight"
        class="block h-auto w-full"
      >
      <span
        v-else
        class="block px-4 py-10 font-heading text-4xl text-bar-ink"
      >{{ settings.title }}</span>
    </NuxtLink>
  </header>
</template>
