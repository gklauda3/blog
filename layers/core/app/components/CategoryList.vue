<script setup lang="ts">
import type { CategoryNode } from '../../shared/utils/categoryTree'

// The categories as nested lists: a category, below it the ones that belong
// to it. Renders itself for every level.
defineProps<{
  nodes: CategoryNode[]
  nested?: boolean
}>()
</script>

<template>
  <ul
    class="space-y-1 text-sm leading-snug"
    :class="{ 'ms-4 mt-1': nested }"
  >
    <li
      v-for="node in nodes"
      :key="node.name"
    >
      <NuxtLink
        :to="termPath('category', node.name)"
        class="text-link hover:underline"
      >{{ node.name }}</NuxtLink>
      <span class="text-muted"> ({{ node.count }})</span>
      <CategoryList
        v-if="node.children.length"
        :nodes="node.children"
        nested
      />
    </li>
  </ul>
</template>
