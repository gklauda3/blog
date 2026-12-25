<script setup lang="ts">
// The box is on every page: it loads only names and counts.
const categories = await useCategoryCounts()
</script>

<template>
  <ul class="space-y-1 text-sm leading-snug">
    <li
      v-for="category in categories"
      :key="category.name"
    >
      <NuxtLink
        :to="termPath('category', category.name)"
        class="text-link hover:underline"
      >{{ category.name }}</NuxtLink>
      <span class="text-muted"> ({{ category.count }})</span>
    </li>
  </ul>
</template>
