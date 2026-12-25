<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <TermPage
    kind="category"
    :slug="String(route.params.slug)"
  />
</template>
