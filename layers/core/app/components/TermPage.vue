<script setup lang="ts">
const props = defineProps<{
  kind: 'category' | 'tag'
  slug: string
}>()

const { t } = useI18n()
const posts = await usePosts()
const settings = await useBlogSettings()

const matching = computed(() => posts.value.filter(post =>
  (props.kind === 'category' ? post.categories : post.tags).some(name => termSlug(name) === props.slug)
))

// The display name is stored only on the posts; the address carries the slug.
const name = computed(() => {
  for (const post of matching.value) {
    const found = (props.kind === 'category' ? post.categories : post.tags).find(entry => termSlug(entry) === props.slug)
    if (found) return found
  }
  return props.slug
})

if (!matching.value.length) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}

const label = computed(() => props.kind === 'category' ? t('term.category') : t('term.tag'))

useSeoMeta({
  title: () => `${label.value}: ${name.value} – ${settings.value.title}`
})
</script>

<template>
  <div>
    <h1 class="mb-2.5 font-heading text-title">
      <span class="text-muted">{{ label }}:</span> {{ name }}
    </h1>
    <PostList
      :posts="matching"
      :page="1"
      :per-page="matching.length"
      :page-to="() => ''"
    />
  </div>
</template>
