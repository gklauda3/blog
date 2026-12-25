<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const language = useInterfaceLanguage()

const store = usePostStore()
const { data: posts, error } = await useAsyncData('admin-posts', () => store.listPosts())

const sorted = computed(() => sortByDate(posts.value ?? []))

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.posts') }), robots: 'noindex' })
</script>

<template>
  <div class="mx-auto max-w-4xl p-4">
    <header class="mb-4 flex flex-wrap items-center gap-3">
      <h1 class="flex-1 text-xl font-semibold">
        {{ t('editor.common.posts') }}
      </h1>
      <EditorAccount />
      <UButton
        to="/admin/media"
        color="neutral"
        variant="ghost"
        icon="i-lucide-images"
        size="sm"
      >
        {{ t('editor.common.mediaLibrary') }}
      </UButton>
      <UButton
        to="/"
        target="_blank"
        color="neutral"
        variant="ghost"
        icon="i-lucide-external-link"
        size="sm"
      >
        {{ t('editor.posts.viewBlog') }}
      </UButton>
      <UButton
        to="/admin/post/new"
        icon="i-lucide-plus"
        size="sm"
      >
        {{ t('editor.common.newPost') }}
      </UButton>
    </header>

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('editor.posts.loadFailed')"
      :description="error.message"
    />

    <p
      v-else-if="!sorted.length"
      class="rounded-md border border-default p-6 text-center text-muted"
    >
      {{ t('editor.posts.empty') }}
    </p>

    <ul
      v-else
      class="divide-y divide-default rounded-md border border-default"
    >
      <li
        v-for="post in sorted"
        :key="post.stem"
      >
        <NuxtLink
          :to="`/admin/post/${post.stem}`"
          class="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 hover:bg-elevated"
        >
          <span class="min-w-0 flex-1 font-medium">{{ post.title || post.stem }}</span>
          <UBadge
            v-if="post.pinned"
            color="neutral"
            variant="subtle"
            size="sm"
          >
            {{ t('editor.common.pinned') }}
          </UBadge>
          <UBadge
            v-if="post.featured"
            color="neutral"
            variant="subtle"
            size="sm"
          >
            {{ t('editor.common.featured') }}
          </UBadge>
          <span class="text-muted">{{ formatPostDate(post.date, language) }}</span>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>
