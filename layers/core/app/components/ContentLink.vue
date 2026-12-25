<script setup lang="ts">
// A link in a text. Addresses of the own site get the form every other link
// of the site has (with the closing slash): otherwise a page would be reached
// under two addresses, and the static build would write it twice.
const props = defineProps<{
  href?: string
}>()

const target = computed(() => props.href ? sitePath(props.href) : undefined)
</script>

<template>
  <a :href="target"><slot /></a>
</template>
