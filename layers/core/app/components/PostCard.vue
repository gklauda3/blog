<script setup lang="ts">
import type { PostCardItem } from '../composables/usePosts'

const props = defineProps<{
  // A list entry comes with its excerpt (or its text, if it has no excerpt
  // marker), the single view with text, categories and tags.
  post: PostCardItem
  // Single view: full text, categories and tags, no link in the title.
  full?: boolean
  // First post on the screen: its images are what a visitor sees first.
  lead?: boolean
}>()

// The first image of the first post is usually the largest thing on the
// screen. Loaded lazily like the others, it would start late and hold the
// page back: it is loaded at once and before the rest (see ContentMedia).
if (props.lead || props.full) provide(LEAD_IMAGE, { claimed: false })

const language = useBlogLanguage()

const to = computed(() => postPath(props.post))
const hasMore = computed(() => !props.full && !!props.post.excerpt)
</script>

<template>
  <!-- The single view is what the search index reads (modules/prerender.ts);
       the file name goes along so that the editor can open the post a hit
       belongs to. -->
  <article
    :data-pagefind-body="full ? '' : undefined"
    :data-pagefind-meta="full ? 'kind[data-kind], stem[data-stem]' : undefined"
    :data-kind="full ? 'post' : undefined"
    :data-stem="full ? post.stem : undefined"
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
        :width="post.imageWidth"
        :height="post.imageHeight"
        :loading="lead || full ? 'eager' : 'lazy'"
        class="mx-auto mb-3 block h-auto w-thumb bg-frame p-1.5 sm:float-left sm:mr-4 sm:mb-2"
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
