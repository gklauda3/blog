<script setup lang="ts">
import type { SplitterItem } from '@nuxt/ui'
import { useMediaQuery } from '@vueuse/core'

// The screen on which a post or a page is edited: a header with the title
// and Save, below it two columns (form and text on the left, preview on the
// right) that can be resized against each other.
defineProps<{
  title: string
  dirty: boolean
  saving: boolean
  // Why Save is switched off, or what it does.
  saveHint: string
  saveDisabled: boolean
}>()

const emit = defineEmits<{
  save: []
}>()

defineSlots<{
  // Further controls in the header, to the left of Save.
  actions?: () => unknown
  edit: () => unknown
  // `inert`: the column border is being dragged, the iframe must not catch the mouse.
  preview: (props: { inert: boolean }) => unknown
}>()

const { t } = useI18n()

// From this window width on both columns stand side by side and can be
// resized against each other; below it only one fits, with a switch above it.
const isWide = useMediaQuery('(min-width: 64rem)')
const pane = ref<'edit' | 'preview'>('edit')

// Minimum width per column in pixels: on the left the form stays readable in
// two columns, on the right the phone preview (375 px plus padding) fits
// without being scaled down.
const COLUMN_MIN_WIDTH = 420
const columns: SplitterItem[] = [
  { slot: 'edit', sizeUnit: 'px', minSize: COLUMN_MIN_WIDTH },
  { slot: 'preview', sizeUnit: 'px', minSize: COLUMN_MIN_WIDTH }
]
const dragging = ref(false)
</script>

<template>
  <AdminPanel
    :title="title"
    flush
  >
    <template #title-trailing>
      <!-- Text, not a colour: the state is readable for everyone, and a
           screen reader hears it together with the heading. -->
      <span
        v-if="dirty"
        class="shrink-0 font-normal text-muted"
      >· {{ t('editor.post.unsaved') }}</span>
    </template>

    <template #actions>
      <slot name="actions" />
      <UTooltip :text="saveHint">
        <span>
          <UButton
            icon="i-lucide-save"
            size="sm"
            :loading="saving"
            :disabled="saveDisabled"
            @click="emit('save')"
          >
            {{ t('editor.common.save') }}
          </UButton>
        </span>
      </UTooltip>
    </template>

    <template
      v-if="!isWide"
      #toolbar
    >
      <UDashboardToolbar>
        <UFieldGroup size="sm">
          <UButton
            color="neutral"
            :variant="pane === 'edit' ? 'solid' : 'outline'"
            :aria-pressed="pane === 'edit'"
            @click="pane = 'edit'"
          >
            {{ t('editor.common.edit') }}
          </UButton>
          <UButton
            color="neutral"
            :variant="pane === 'preview' ? 'solid' : 'outline'"
            :aria-pressed="pane === 'preview'"
            @click="pane = 'preview'"
          >
            {{ t('editor.common.preview') }}
          </UButton>
        </UFieldGroup>
      </UDashboardToolbar>
    </template>

    <USplitter
      v-if="isWide"
      :items="columns"
      auto-save-id="blog-editor-columns"
      class="min-h-0 flex-1"
      :ui="{ panel: 'min-h-0', handle: 'border-x border-default bg-elevated hover:bg-accented data-[state=drag]:bg-accented' }"
      @dragging="(_index: number, active: boolean) => dragging = active"
    >
      <template #edit>
        <slot name="edit" />
      </template>
      <template #preview>
        <slot
          name="preview"
          :inert="dragging"
        />
      </template>
    </USplitter>

    <div
      v-else
      class="flex min-h-0 flex-1"
    >
      <div
        v-show="pane === 'edit'"
        class="flex min-h-0 min-w-0 flex-1"
      >
        <slot name="edit" />
      </div>
      <div
        v-show="pane === 'preview'"
        class="flex min-h-0 min-w-0 flex-1"
      >
        <slot
          name="preview"
          :inert="false"
        />
      </div>
    </div>
  </AdminPanel>
</template>
