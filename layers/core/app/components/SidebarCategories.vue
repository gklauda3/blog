<script setup lang="ts">
// The box is on every page: it loads only names and counts.
const categories = await useCategoryTree()
</script>

<template>
  <CategoryList :nodes="categories" />
</template>
