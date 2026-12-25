<script setup lang="ts">
import type { MediaItem } from '../composables/useMediaStore'

// Left column of the editor: details of the post and the text, visual or as source.
const draft = defineModel<PostDraft>({ required: true })

const props = defineProps<{
  isNew: boolean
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

const mode = ref<'visual' | 'source'>('visual')

// Image fields can be filled from the media library.
const pickerOpen = ref(false)
const pickerField = ref<'image' | 'featuredImage'>('image')

function pickFor(field: 'image' | 'featuredImage') {
  pickerField.value = field
  pickerOpen.value = true
}

function onPicked(item: MediaItem) {
  draft.value[pickerField.value] = item.url
}
</script>

<template>
  <section
    class="min-h-0 min-w-0 flex-1 overflow-y-auto"
    :aria-label="t('editor.common.edit')"
  >
    <UCollapsible
      :default-open="isNew"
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
            class="sm:col-span-2"
          >
            <UInput
              v-model="draft.title"
              class="w-full"
            />
          </UFormField>

          <UFormField :label="t('editor.post.fields.date')">
            <UInput
              v-model="draft.date"
              type="date"
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.slug')"
            :hint="`/${draft.postId}/${draft.slug || '…'}`"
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
            <UFieldGroup class="w-full">
              <UInput
                v-model="draft.image"
                placeholder="/uploads/…"
                class="min-w-0 flex-1"
              />
              <UButton
                icon="i-lucide-image"
                color="neutral"
                variant="outline"
                :title="t('editor.post.fields.pickFromLibrary')"
                :aria-label="t('editor.post.fields.pickFromLibrary')"
                @click="pickFor('image')"
              />
            </UFieldGroup>
          </UFormField>

          <USwitch
            v-model="draft.pinned"
            :label="t('editor.common.pinned')"
            :description="t('editor.post.fields.pinnedDescription')"
          />

          <USwitch
            v-model="draft.featured"
            :label="t('editor.common.featured')"
            :description="t('editor.post.fields.featuredDescription')"
          />

          <UFormField
            v-if="draft.featured"
            :label="t('editor.post.fields.featuredImage')"
            class="sm:col-span-2"
          >
            <UFieldGroup class="w-full">
              <UInput
                v-model="draft.featuredImage"
                placeholder="/uploads/…"
                class="min-w-0 flex-1"
              />
              <UButton
                icon="i-lucide-image"
                color="neutral"
                variant="outline"
                :title="t('editor.post.fields.pickFromLibrary')"
                :aria-label="t('editor.post.fields.pickFromLibrary')"
                @click="pickFor('featuredImage')"
              />
            </UFieldGroup>
          </UFormField>
        </div>
      </template>
    </UCollapsible>

    <div class="flex items-center gap-2 border-b border-default px-4 py-2">
      <span class="text-muted">{{ t('editor.post.text.label') }}</span>
      <UFieldGroup size="xs">
        <UButton
          color="neutral"
          :variant="mode === 'visual' ? 'solid' : 'outline'"
          icon="i-lucide-pilcrow"
          @click="mode = 'visual'"
        >
          {{ t('editor.post.text.visual') }}
        </UButton>
        <UButton
          color="neutral"
          :variant="mode === 'source' ? 'solid' : 'outline'"
          icon="i-lucide-code"
          @click="mode = 'source'"
        >
          {{ t('editor.post.text.source') }}
        </UButton>
      </UFieldGroup>
    </div>

    <!-- The two views share the Markdown text. On switching, the visual
         editor is rebuilt and reads the text in afresh. -->
    <BlogEditor
      v-if="mode === 'visual'"
      v-model="draft.markdown"
    />
    <UTextarea
      v-else
      v-model="draft.markdown"
      autoresize
      :rows="20"
      variant="none"
      spellcheck="false"
      :aria-label="t('editor.post.text.sourceLabel')"
      class="w-full"
      :ui="{ base: 'px-4 py-3 font-mono text-[13px] leading-relaxed' }"
    />

    <MediaPicker
      v-model:open="pickerOpen"
      @select="onPicked"
    />
  </section>
</template>
