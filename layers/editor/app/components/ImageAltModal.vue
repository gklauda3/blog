<script setup lang="ts">
import type { MediaItem } from '../composables/useMediaStore'

// Asks for the description of an image before it goes into the text. Without
// the question the field would stay empty: nobody goes looking for it later.
const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  // The image picked in the media library.
  item?: MediaItem
}>()

const emit = defineEmits<{
  insert: [item: MediaItem, alt: string]
}>()

const { t } = useI18n()

const alt = ref('')

watch(open, (isOpen) => {
  if (isOpen) alt.value = ''
})

function insert() {
  if (!props.item) return
  emit('insert', props.item, alt.value.trim())
  open.value = false
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="t('editor.imageAlt.title')"
    :description="t('editor.imageAlt.description')"
  >
    <template #body>
      <form
        class="grid gap-4"
        @submit.prevent="insert"
      >
        <img
          v-if="item"
          :src="item.url"
          alt=""
          class="max-h-48 justify-self-center rounded-md object-contain"
        >
        <UFormField
          :label="t('editor.imageAlt.label')"
          :help="t('editor.imageAlt.help')"
        >
          <UInput
            v-model="alt"
            autofocus
            class="w-full"
          />
        </UFormField>
        <div class="flex justify-end gap-2">
          <UButton
            color="neutral"
            variant="ghost"
            @click="open = false"
          >
            {{ t('editor.common.cancel') }}
          </UButton>
          <UButton type="submit">
            {{ t('editor.imageAlt.insert') }}
          </UButton>
        </div>
      </form>
    </template>
  </UModal>
</template>
