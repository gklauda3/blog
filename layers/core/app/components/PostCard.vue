<script setup lang="ts">
import type { PostCardItem } from '../composables/usePosts'

const props = defineProps<{
  // A list entry comes with its excerpt (or its text, if it has no excerpt
  // marker), the single view with text, categories and tags.
  post: PostCardItem
  // Single view: full text, categories and tags, no link in the title.
  full?: boolean
}>()

const language = useBlogLanguage()

const to = computed(() => postPath(props.post))
const hasMore = computed(() => !props.full && !!props.post.excerpt)
</script>

<template>
  <article
    class="mb-2.5 border border-line px-2.5 pt-4 pb-2.5 sm:px-5"
    :class="post.pinned && !full ? 'bg-surface-pinned' : 'bg-surface'"
  >
    <component
      :is="full ? 'h1' : 'h2'"
      class="font-heading text-title text-link"
    >
      <template v-if="full">
        {{ post.title }}
      </template>
      <NuxtLink
        v-else
        :to="to"
        class="hover:underline"
      >
        {{ post.title }}
      </NuxtLink>
    </component>

    <p class="mt-0.5">
      <time
        :datetime="post.date"
        class="border-b border-dotted border-ink/60 text-meta"
      >{{ formatPostDate(post.date, language) }}</time>
    </p>

    <div class="prose-body mt-3 flow-root">
      <img
        v-if="post.image"
        :src="post.imageThumb ?? post.image"
        alt=""
        loading="lazy"
        class="mx-auto mb-3 block w-thumb bg-frame p-1.5 sm:float-left sm:mr-4 sm:mb-2"
      >
      <ContentRenderer
        :value="post"
        :excerpt="!full"
        :prose="false"
        :components="contentComponents"
      />
    </div>

    <p
      v-if="hasMore"
      class="mt-1"
    >
      <NuxtLink
        :to="to"
        class="inline-block rounded-sm bg-bar bg-bar-gradient px-3 py-1.5 text-meta font-bold text-bar-ink hover:opacity-85"
      >
        {{ $t('post.readMore') }}
      </NuxtLink>
    </p>

    <PostTerms
      v-if="full"
      :categories="post.categories ?? []"
      :tags="post.tags ?? []"
    />
  </article>
</template>
