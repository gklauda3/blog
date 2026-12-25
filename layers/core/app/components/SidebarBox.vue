<script setup lang="ts">
import type { SidebarCollectionItem } from '@nuxt/content'

const props = defineProps<{
  box: SidebarCollectionItem
}>()

const { locale } = useI18n()
const posts = await usePosts()
const settings = await useBlogSettings()

const RECENT_POSTS = 5
const recentPosts = computed(() => posts.value.slice(0, RECENT_POSTS))

const categories = computed(() => {
  const counts = new Map<string, number>()
  for (const post of posts.value) {
    for (const name of post.categories) counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts].sort((a, b) => a[0].localeCompare(b[0], locale.value))
})

// A box without text of its own (front matter only) has an empty body.
const hasBody = computed(() => (props.box.body?.value?.length ?? 0) > 0)
</script>

<template>
  <section class="mb-5 bg-surface shadow-box">
    <h3
      v-if="box.heading"
      class="bg-bar bg-bar-gradient px-3 py-0.5 text-[0.9375rem] leading-5 text-bar-ink"
    >
      {{ box.heading }}
    </h3>

    <div class="px-3 py-2.5">
      <ChannelLinks
        v-if="box.kind === 'channels'"
        :channels="settings.channels"
      />

      <SearchForm v-else-if="box.kind === 'search'" />

      <ul
        v-else-if="box.kind === 'recent'"
        class="space-y-1.5 text-sm leading-snug"
      >
        <li
          v-for="post in recentPosts"
          :key="post.postId"
        >
          <NuxtLink
            :to="postPath(post)"
            class="text-link hover:underline"
          >{{ post.title }}</NuxtLink>
        </li>
      </ul>

      <ul
        v-else-if="box.kind === 'categories'"
        class="space-y-1 text-sm leading-snug"
      >
        <li
          v-for="[name, count] in categories"
          :key="name"
        >
          <NuxtLink
            :to="termPath('category', name)"
            class="text-link hover:underline"
          >{{ name }}</NuxtLink>
          <span class="text-muted"> ({{ count }})</span>
        </li>
      </ul>

      <template v-else>
        <EmbedPlayer
          v-if="box.kind === 'embed' && box.url"
          :url="box.url"
          class="mb-2"
        />
        <div
          v-if="hasBody"
          class="prose-body prose-compact"
        >
          <ContentRenderer
            :value="box"
            :prose="false"
          />
        </div>
      </template>
    </div>
  </section>
</template>
