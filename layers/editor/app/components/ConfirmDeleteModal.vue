<script setup lang="ts">
// Asks before something is deleted for good. Deleting is a commit, and there
// is no trash to get it back from.
const open = defineModel<boolean>('open', { required: true })

defineProps<{
  title: string
  description: string
  // The deletion is running: the dialog stays until it is through.
  loading?: boolean
}>()

const emit = defineEmits<{
  confirm: []
}>()

const { t } = useI18n()
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :description="description"
    :dismissible="!loading"
    :ui="{ footer: 'justify-end' }"
  >
    <template #footer>
      <UButton
        color="neutral"
        variant="outline"
        :disabled="loading"
        @click="open = false"
      >
        {{ t('editor.common.cancel') }}
      </UButton>
      <UButton
        color="error"
        icon="i-lucide-trash-2"
        :loading="loading"
        @click="emit('confirm')"
      >
        {{ t('editor.common.delete') }}
      </UButton>
    </template>
  </UModal>
</template>
