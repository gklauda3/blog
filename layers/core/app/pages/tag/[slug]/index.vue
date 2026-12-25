<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <TermPage
    kind="tag"
    :slug="String(route.params.slug)"
    :page="1"
  />
</template>
