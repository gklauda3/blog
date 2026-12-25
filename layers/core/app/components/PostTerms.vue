<script setup lang="ts">
defineProps<{
  categories: string[]
  tags: string[]
}>()
</script>

<template>
  <div class="mt-4 text-meta text-muted">
    <p v-if="categories.length">
      {{ $t('post.categories') }}
      <template
        v-for="(name, index) in categories"
        :key="name"
      >
        <NuxtLink
          :to="termPath('category', name)"
          class="text-link hover:underline"
        >{{ name }}</NuxtLink><span v-if="index < categories.length - 1">, </span>
      </template>
    </p>
    <p v-if="tags.length">
      {{ $t('post.tags') }}
      <template
        v-for="(name, index) in tags"
        :key="name"
      >
        <NuxtLink
          :to="termPath('tag', name)"
          class="text-link hover:underline"
        >{{ name }}</NuxtLink><span v-if="index < tags.length - 1">, </span>
      </template>
    </p>
  </div>
</template>
