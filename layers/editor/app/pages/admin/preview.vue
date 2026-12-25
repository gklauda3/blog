<script setup lang="ts">
// Preview route: runs in the iframe of the editor and shows the post in the
// blog layout of the project. The editor sends the current state as a
// message; nothing is saved or published here.
//
// It deliberately does not use the `admin` layout: the preview shows the blog
// as visitors see it, so it keeps the language of the blog (the default
// locale) and does not follow the browser like the editor around it.
import type { PostsCollectionItem } from '@nuxt/content'
import { parseMarkdown } from '@nuxtjs/mdc/runtime'

const { t } = useI18n()

// The site does not serve freshly uploaded images yet: the preview fetches
// them from the repository like the editor.
useMediaFallback()

const view = ref<PreviewView>('post')
const post = shallowRef<PostsCollectionItem>()

// Counts the jobs so that a slow older run does not overwrite a newer one.
let renderRun = 0

async function render(message: PreviewUpdateMessage) {
  const run = ++renderRun
  const { draft } = message

  let parsed: Awaited<ReturnType<typeof parseMarkdown>>
  try {
    parsed = await parseMarkdown(draft.markdown, { highlight: false })
  } catch {
    // In the middle of typing the text can be unreadable for a moment: the
    // last good state stays, instead of the preview going blank.
    return
  }
  if (run !== renderRun) return

  view.value = message.view
  post.value = {
    id: 'preview',
    stem: `posts/${draft.date}-${draft.slug || 'preview'}`,
    path: '',
    title: draft.title || t('editor.preview.untitled'),
    description: draft.description,
    postId: draft.postId,
    date: draft.date,
    image: draft.image || undefined,
    categories: draft.categories,
    tags: draft.tags,
    featured: draft.featured,
    featuredImage: draft.featuredImage || undefined,
    pinned: draft.pinned,
    body: parsed.body,
    excerpt: parsed.excerpt
  } as unknown as PostsCollectionItem
}

function onMessage(event: MessageEvent) {
  if (event.origin !== window.location.origin || !isPreviewUpdate(event.data)) return
  render(event.data)
}

// The preview is for looking at: a click on a link would lead it to another
// page and cut the connection to the editor.
function blockNavigation(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('a')) {
    event.preventDefault()
    event.stopPropagation()
  }
}

onMounted(() => {
  window.addEventListener('message', onMessage)
  document.addEventListener('click', blockNavigation, true)
  window.parent?.postMessage({ type: PREVIEW_READY }, window.location.origin)
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  document.removeEventListener('click', blockNavigation, true)
})

useSeoMeta({ title: () => t('editor.common.preview'), robots: 'noindex' })
</script>

<template>
  <div>
    <PostCard
      v-if="post"
      :key="view"
      :post="post"
      :full="view === 'post'"
    />
    <p
      v-else
      class="border border-line bg-surface p-5 text-muted"
    >
      {{ t('editor.preview.waiting') }}
    </p>
  </div>
</template>
