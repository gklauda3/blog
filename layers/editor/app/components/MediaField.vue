<script setup lang="ts">
import type { MediaItem } from '../composables/useMediaStore'

// A field for the address of an image, with a button that fills it from the
// media library. Belongs inside a UFormField, which gives it its label.
const model = defineModel<string>({ required: true })

const { t } = useI18n()

const pickerOpen = ref(false)

function onPicked(item: MediaItem) {
  model.value = item.url
}
</script>

<template>
  <UFieldGroup class="w-full">
    <UInput
      v-model="model"
      placeholder="/uploads/…"
      class="min-w-0 flex-1"
    />
    <UTooltip :text="t('editor.post.fields.pickFromLibrary')">
      <UButton
        icon="i-lucide-image"
        color="neutral"
        variant="outline"
        :aria-label="t('editor.post.fields.pickFromLibrary')"
        @click="pickerOpen = true"
      />
    </UTooltip>
  </UFieldGroup>

  <MediaPicker
    v-model:open="pickerOpen"
    images-only
    @select="onPicked"
  />
</template>
