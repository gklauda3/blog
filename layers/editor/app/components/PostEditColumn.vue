<script setup lang="ts">
// Left column of the post editor: details of the post and the text, visual or
// as source. "Featured" and "pinned" are not here but in the header of the
// screen, next to Save.
const draft = defineModel<PostDraft>({ required: true })

const props = defineProps<{
  isNew: boolean
  // The field that keeps the post from being saved; the message appears at it.
  problem?: DraftProblem
}>()

const { t } = useI18n()

// For a new post the slug follows the title until it is changed by hand.
// After the first save it is fixed: it is part of the file name and of the
// public address.
const slugEdited = ref(!props.isNew)
watch(() => draft.value.title, (title) => {
  if (!slugEdited.value) draft.value.slug = termSlug(title)
})
watch(() => props.isNew, (isNew) => {
  if (!isNew) slugEdited.value = true
})

// A field with an objection must be visible: the section opens for it.
const detailsOpen = ref(props.isNew)
watch(() => props.problem, (problem) => {
  if (problem) detailsOpen.value = true
})
</script>

<template>
  <section
    class="min-h-0 min-w-0 flex-1 overflow-y-auto"
    :aria-label="t('editor.common.edit')"
  >
    <UCollapsible
      v-model:open="detailsOpen"
      class="border-b border-default"
    >
      <UButton
        color="neutral"
        variant="ghost"
        trailing-icon="i-lucide-chevron-down"
        block
        class="justify-between rounded-none px-4 py-2.5 font-semibold"
      >
        {{ t('editor.post.fields.section') }}
      </UButton>

      <template #content>
        <div class="grid gap-3 px-4 pb-4 sm:grid-cols-2">
          <UFormField
            :label="t('editor.post.fields.title')"
            :error="problem === 'title' ? t('editor.post.problems.title') : undefined"
            required
            class="sm:col-span-2"
          >
            <UInput
              v-model="draft.title"
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.date')"
            :error="problem === 'date' ? t('editor.post.problems.date') : undefined"
            required
          >
            <UInput
              v-model="draft.date"
              type="date"
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.slug')"
            :hint="`/${draft.postId}/${draft.slug || '…'}`"
            :error="problem === 'slug' ? t('editor.post.problems.slug') : undefined"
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

          <UFormField :label="t('editor.post.fields.categories')">
            <UInputTags
              v-model="draft.categories"
              :placeholder="t('editor.post.fields.termsPlaceholder')"
              class="w-full"
            />
          </UFormField>

          <UFormField :label="t('editor.post.fields.tags')">
            <UInputTags
              v-model="draft.tags"
              :placeholder="t('editor.post.fields.termsPlaceholder')"
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.image')"
            class="sm:col-span-2"
          >
            <MediaField v-model="draft.image" />
          </UFormField>

          <!-- Only a featured post has a use for the slider image. -->
          <UFormField
            v-if="draft.featured"
            :label="t('editor.post.fields.featuredImage')"
            :help="t('editor.post.fields.featuredImageHelp')"
            class="sm:col-span-2"
          >
            <MediaField v-model="draft.featuredImage" />
          </UFormField>
        </div>
      </template>
    </UCollapsible>

    <MarkdownField
      v-model="draft.markdown"
      excerpt-marker
    />
  </section>
</template>
