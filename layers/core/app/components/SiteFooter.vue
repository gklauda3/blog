<script setup lang="ts">
const settings = await useBlogSettings()
</script>

<template>
  <footer class="bg-bar px-4 py-3 text-meta text-bar-ink/70">
    {{ settings.footer ?? settings.title }}
  </footer>
</template>
