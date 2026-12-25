<script setup lang="ts">
const route = useRoute()
const term = ref(typeof route.query.q === 'string' ? route.query.q : '')

function submit() {
  const query = term.value.trim()
  if (query) navigateTo({ path: '/search/', query: { q: query } })
}
</script>

<template>
  <form
    role="search"
    class="flex gap-1.5"
    @submit.prevent="submit"
  >
    <input
      v-model="term"
      type="search"
      :aria-label="$t('search.label')"
      :placeholder="$t('search.placeholder')"
      class="min-w-0 flex-1 border border-line bg-surface px-2 py-1 text-sm"
    >
    <button
      type="submit"
      class="rounded-sm bg-bar bg-bar-gradient px-3 py-1 text-meta font-bold text-bar-ink hover:opacity-85"
    >
      {{ $t('search.submit') }}
    </button>
  </form>
</template>
