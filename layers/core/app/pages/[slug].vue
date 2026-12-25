<script setup lang="ts">
const { t } = useI18n()
const route = useRoute()
const settings = await useBlogSettings()

const { data: page } = await useAsyncData(`page-${route.params.slug}`, () =>
  queryCollection('pages').path(`/pages/${route.params.slug}`).first()
)

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}

useSeoMeta({
  title: () => `${page.value?.title} – ${settings.value.title}`,
  description: () => page.value?.description
})
</script>

<template>
  <article
    v-if="page"
    class="border border-line bg-surface px-2.5 pt-4 pb-2.5 sm:px-5"
  >
    <h1 class="font-heading text-title text-link">
      {{ page.title }}
    </h1>
    <div class="prose-body mt-3">
      <ContentRenderer
        :value="page"
        :prose="false"
      />
    </div>
  </article>
</template>
