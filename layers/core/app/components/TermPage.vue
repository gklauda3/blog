<script setup lang="ts">
import type { TermKind } from '../../shared/utils/postIndex'

const props = defineProps<{
  kind: TermKind
  slug: string
  page: number
}>()

const { t } = useI18n()
const settings = await useBlogSettings()
const term = await useTermPage(props.kind, props.slug, props.page, settings.value.postsPerPage)

if (!term.value.total || props.page > pageCount(term.value.total, settings.value.postsPerPage)) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}

const label = computed(() => props.kind === 'category' ? t('term.category') : t('term.tag'))

useSeoMeta({
  title: () => [
    `${label.value}: ${term.value.name}`,
    ...(props.page > 1 ? [t('list.pageTitle', { page: props.page })] : []),
    settings.value.title
  ].join(' – ')
})
</script>

<template>
  <div>
    <h1 class="mb-2.5 font-heading text-title">
      <span class="text-muted">{{ label }}:</span> {{ term.name }}
    </h1>
    <PostList
      :posts="term.posts"
      :page="page"
      :per-page="settings.postsPerPage"
      :total="term.total"
      :page-to="(target: number) => termPagePath(kind, slug, target)"
    />
  </div>
</template>
