<script setup lang="ts">
import type { PostsCollectionItem } from '@nuxt/content'

defineProps<{
  posts: PostsCollectionItem[]
}>()

const { t } = useI18n()

// Content that moves on its own needs a way to stop it. The button does
// that, and people who asked their system for less motion get a slider that
// only moves when they move it.
const paused = ref(false)

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) paused.value = true
})

// Hovering and keyboard focus only halt the slides for as long as they last.
// `stopOnInteraction` would end them for good without the button knowing.
const autoplay = computed(() => paused.value
  ? false
  : { delay: 7000, stopOnInteraction: false, stopOnMouseEnter: true, stopOnFocusIn: true })
</script>

<template>
  <div class="relative mb-10">
    <UButton
      :icon="paused ? 'i-lucide-play' : 'i-lucide-pause'"
      :aria-label="paused ? t('slider.play') : t('slider.pause')"
      color="neutral"
      variant="solid"
      size="xs"
      class="absolute top-2 right-2 z-10"
      @click="paused = !paused"
    />
    <UCarousel
      v-slot="{ item }"
      :items="posts"
      loop
      dots
      :autoplay="autoplay"
      :aria-label="t('slider.label')"
      :ui="{ dot: 'bg-ink/25 data-[state=active]:bg-ink' }"
    >
      <NuxtLink
        :to="postPath(item)"
        class="relative block aspect-[11/5] bg-bar bg-cover bg-center"
        :style="item.featuredImage || item.image ? { backgroundImage: `url(${item.featuredImage || item.image})` } : undefined"
      >
        <span class="absolute inset-x-0 bottom-0 block bg-black/80 px-2.5 py-1.5 text-white">
          <span class="block text-lg leading-snug font-bold">{{ item.title }}</span>
          <span class="line-clamp-2 text-sm leading-snug max-sm:hidden">{{ item.description }}</span>
        </span>
      </NuxtLink>
    </UCarousel>
  </div>
</template>
