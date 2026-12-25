<script setup lang="ts">
import type { MediaItem } from '../composables/useMediaStore'

// Picker dialog: the media library in a window. Uploading works in it just the same.
const open = defineModel<boolean>('open', { required: true })

defineProps<{
  // Only images can be picked.
  imagesOnly?: boolean
}>()

const emit = defineEmits<{
  select: [item: MediaItem]
}>()

const { t } = useI18n()

function onSelect(item: MediaItem) {
  emit('select', item)
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="t('editor.media.picker.title')"
    :description="t('editor.media.picker.description')"
    :ui="{ content: 'max-w-5xl h-[80vh]', body: 'flex min-h-0 flex-1 flex-col p-0 sm:p-0' }"
  >
    <template #body>
      <MediaLibrary
        selectable
        :images-only="imagesOnly"
        @select="onSelect"
      />
    </template>
  </UModal>
</template>
