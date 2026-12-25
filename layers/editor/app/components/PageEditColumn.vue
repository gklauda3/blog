<script setup lang="ts">
// Left column of the page editor: the few details a static page has, and its text.
const draft = defineModel<PageDraft>({ required: true })

const props = defineProps<{
  isNew: boolean
  // What keeps the page from being saved; the message appears at the field.
  problem?: PageDraftProblem
}>()

const { t } = useI18n()

// For a new page the slug follows the title until it is changed by hand. An
// existing page keeps its slug unless someone changes it on purpose: it is
// the public address, and links to it would break.
const slugEdited = ref(!props.isNew)
watch(() => draft.value.title, (title) => {
  if (!slugEdited.value) draft.value.slug = termSlug(title)
})
watch(() => props.isNew, (isNew) => {
  if (!isNew) slugEdited.value = true
})

const slugError = computed(() => {
  if (props.problem === 'slug') return t('editor.page.problems.slug')
  if (props.problem === 'reserved') return t('editor.page.problems.reserved', { slug: draft.value.slug })
  if (props.problem === 'taken') return t('editor.page.problems.taken')
  return undefined
})
</script>

<template>
  <section
    class="min-h-0 min-w-0 flex-1 overflow-y-auto"
    :aria-label="t('editor.common.edit')"
  >
    <div class="grid gap-3 border-b border-default px-4 py-4 sm:grid-cols-2">
      <UFormField
        :label="t('editor.post.fields.title')"
        :error="problem === 'title' ? t('editor.post.problems.title') : undefined"
        required
      >
        <UInput
          v-model="draft.title"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="t('editor.post.fields.slug')"
        :hint="`/${draft.slug || '…'}`"
        :help="isNew ? undefined : t('editor.page.slugHelp')"
        :error="slugError"
        required
      >
        <UInput
          v-model="draft.slug"
          class="w-full"
          @update:model-value="slugEdited = true"
        />
      </UFormField>

      <UFormField
        :label="t('editor.post.fields.description')"
        class="sm:col-span-2"
      >
        <UTextarea
          v-model="draft.description"
          :rows="2"
          autoresize
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="t('editor.post.fields.draft')"
        :help="t('editor.post.fields.draftHelp')"
        class="sm:col-span-2"
      >
        <USwitch v-model="draft.isDraft" />
      </UFormField>
    </div>

    <MarkdownField v-model="draft.markdown" />
  </section>
</template>
