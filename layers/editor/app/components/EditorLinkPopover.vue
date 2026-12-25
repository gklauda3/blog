<script setup lang="ts">
// Link dialog of the toolbar. Taken over from docu, texts translated.
import type { Editor } from '@tiptap/vue-3'

const props = defineProps<{
  editor: Editor
}>()

const { t } = useI18n()

const open = ref(false)
const url = ref('')

const active = computed(() => props.editor.isActive('link'))
const disabled = computed(() => {
  if (!props.editor.isEditable) return true
  return props.editor.state.selection.empty && !props.editor.isActive('link')
})

watch(() => props.editor, (editor, _, onCleanup) => {
  if (!editor) return

  const updateUrl = () => {
    url.value = editor.getAttributes('link').href || ''
  }

  updateUrl()
  editor.on('selectionUpdate', updateUrl)
  onCleanup(() => {
    editor.off('selectionUpdate', updateUrl)
  })
}, { immediate: true })

function setLink() {
  if (!url.value) return

  const isEmpty = props.editor.state.selection.empty
  let chain = props.editor.chain().focus().extendMarkRange('link').setLink({ href: url.value })
  if (isEmpty) chain = chain.insertContent({ type: 'text', text: url.value })

  chain.run()
  open.value = false
}

function removeLink() {
  props.editor.chain().focus().extendMarkRange('link').unsetLink().setMeta('preventAutolink', true).run()
  url.value = ''
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    event.preventDefault()
    setLink()
  }
}
</script>

<template>
  <UPopover
    v-model:open="open"
    :ui="{ content: 'p-0.5' }"
  >
    <UTooltip :text="t('editor.toolbar.link')">
      <UButton
        icon="i-lucide-link"
        color="neutral"
        active-color="primary"
        variant="ghost"
        active-variant="soft"
        size="sm"
        :active="active"
        :disabled="disabled"
        :aria-label="t('editor.toolbar.link')"
      />
    </UTooltip>

    <template #content>
      <UInput
        v-model="url"
        autofocus
        name="url"
        type="url"
        variant="none"
        :placeholder="t('editor.toolbar.linkPlaceholder')"
        :aria-label="t('editor.toolbar.linkAddress')"
        @keydown="onKeydown"
      >
        <div class="mr-0.5 flex items-center">
          <UButton
            icon="i-lucide-corner-down-left"
            variant="ghost"
            size="sm"
            :disabled="!url"
            :title="t('editor.toolbar.setLink')"
            :aria-label="t('editor.toolbar.setLink')"
            @click="setLink"
          />
          <UButton
            icon="i-lucide-trash"
            color="neutral"
            variant="ghost"
            size="sm"
            :disabled="!active"
            :title="t('editor.toolbar.removeLink')"
            :aria-label="t('editor.toolbar.removeLink')"
            @click="removeLink"
          />
        </div>
      </UInput>
    </template>
  </UPopover>
</template>
