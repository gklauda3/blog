<script setup lang="ts">
import type { SidebarBoxEntry } from '../composables/useSidebarStore'

// One box of the sidebar as a card, like a widget in WordPress: collapsed it
// shows what it is and can be moved; opened it shows the fields of its kind
// with Save, Delete and Done.
const draft = defineModel<SidebarBoxDraft>('draft', { required: true })

const props = defineProps<{
  entry: SidebarBoxEntry
  open: boolean
  // Place in the sidebar, counted from 1, and the number of boxes.
  position: number
  total: number
  saving: boolean
  // Why nothing can be written (view only); the writing buttons are disabled as long as this is set.
  readOnlyHint?: string
  // Where the box being dragged would land relative to this one.
  dropMark?: 'before' | 'after'
}>()

const emit = defineEmits<{
  'toggle': []
  'save': []
  'delete': []
  'move': [direction: -1 | 1]
  'drag-start': [event: DragEvent]
  'drag-end': []
}>()

const { t } = useI18n()
const { infoOf } = useSidebarKinds()

const info = computed(() => infoOf(draft.value.kind))
const isNew = computed(() => !props.entry.stored)
const unsaved = computed(() => isNew.value || boxFingerprint(draft.value) !== props.entry.saved)

// What tells the boxes of one kind apart: the heading, otherwise the start of the text.
const summary = computed(() => draft.value.heading || boxExcerpt(draft.value.markdown))
// The name the buttons of this card use.
const name = computed(() => summary.value ? `${info.value.label}: ${summary.value}` : info.value.label)

const problem = computed(() => boxDraftProblem(draft.value))
const saveHint = computed(() => {
  if (props.readOnlyHint) return props.readOnlyHint
  if (problem.value === 'url') return t('editor.sidebar.problems.url')
  if (!unsaved.value) return t('editor.post.saveHints.clean')
  return t('editor.post.saveHints.commit')
})

// The player the site will show for the address, or that it will only link.
const embed = computed(() => draft.value.kind === 'embed' && !problem.value ? resolveEmbed(draft.value.url.trim()) : undefined)

const bodyId = useId()
</script>

<template>
  <li
    :data-box-key="entry.key"
    class="relative rounded-md border bg-default"
    :class="open ? 'border-accented shadow-sm' : 'border-default'"
  >
    <!-- Marks where a dragged box would land. -->
    <div
      v-if="dropMark"
      class="pointer-events-none absolute inset-x-0 h-0.5 bg-primary"
      :class="dropMark === 'before' ? '-top-1.5' : '-bottom-1.5'"
    />

    <div class="flex items-center gap-1 p-1.5">
      <!-- For the mouse only: the keyboard moves a box with the arrow buttons. -->
      <span
        draggable="true"
        aria-hidden="true"
        class="flex cursor-grab items-center rounded-sm p-1 text-dimmed hover:text-default active:cursor-grabbing"
        :title="t('editor.sidebar.dragHint')"
        @dragstart="emit('drag-start', $event)"
        @dragend="emit('drag-end')"
      >
        <UIcon
          name="i-lucide-grip-vertical"
          class="size-4"
        />
      </span>

      <h3 class="min-w-0 flex-1">
        <button
          type="button"
          class="flex w-full items-center gap-2 rounded-sm px-1 py-1 text-start outline-primary focus-visible:outline-2"
          data-box-toggle
          :aria-expanded="open"
          :aria-controls="bodyId"
          @click="emit('toggle')"
        >
          <UIcon
            :name="info.icon"
            class="size-4 shrink-0 text-muted"
          />
          <span class="shrink-0 font-medium text-highlighted">{{ info.label }}</span>
          <span
            v-if="summary"
            class="min-w-0 truncate text-muted"
          >{{ summary }}</span>
          <UIcon
            name="i-lucide-chevron-down"
            class="ms-auto size-4 shrink-0 text-dimmed transition-transform"
            :class="{ 'rotate-180': open }"
          />
        </button>
      </h3>

      <UBadge
        v-if="!draft.visible"
        color="neutral"
        variant="subtle"
        icon="i-lucide-eye-off"
      >
        {{ t('editor.sidebar.hidden') }}
      </UBadge>
      <UBadge
        v-if="unsaved"
        color="warning"
        variant="subtle"
        icon="i-lucide-circle-dot"
      >
        {{ isNew ? t('editor.sidebar.notSavedYet') : t('editor.post.unsaved') }}
      </UBadge>

      <UTooltip :text="t('editor.sidebar.moveUp')">
        <span class="inline-flex">
          <UButton
            icon="i-lucide-arrow-up"
            color="neutral"
            variant="ghost"
            size="xs"
            data-box-move="-1"
            :disabled="position === 1"
            :aria-label="t('editor.sidebar.moveUpLabel', { name })"
            @click="emit('move', -1)"
          />
        </span>
      </UTooltip>
      <UTooltip :text="t('editor.sidebar.moveDown')">
        <span class="inline-flex">
          <UButton
            icon="i-lucide-arrow-down"
            color="neutral"
            variant="ghost"
            size="xs"
            data-box-move="1"
            :disabled="position === total"
            :aria-label="t('editor.sidebar.moveDownLabel', { name })"
            @click="emit('move', 1)"
          />
        </span>
      </UTooltip>
    </div>

    <div
      v-if="open"
      :id="bodyId"
      role="group"
      :aria-label="name"
      class="border-t border-default"
    >
      <div class="grid gap-3 p-3">
        <p class="text-muted">
          {{ info.description }}
        </p>

        <UFormField
          :label="t('editor.sidebar.fields.heading')"
          :help="t('editor.sidebar.fields.headingHelp')"
        >
          <UInput
            v-model="draft.heading"
            data-box-first-field
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-if="draft.kind === 'embed'"
          :label="t('editor.sidebar.fields.url')"
          :help="embed ? (embed.src ? t('editor.sidebar.fields.urlPlayer', { provider: embed.provider }) : t('editor.sidebar.fields.urlLinkOnly', { provider: embed.provider })) : undefined"
          :error="unsaved && draft.url && problem === 'url' ? t('editor.sidebar.problems.url') : undefined"
          required
        >
          <UInput
            v-model="draft.url"
            type="url"
            placeholder="https://"
            class="w-full"
          />
        </UFormField>

        <USwitch
          v-model="draft.visible"
          :label="t('editor.sidebar.fields.visible')"
          :description="t('editor.sidebar.fields.visibleDescription')"
        />
      </div>

      <div
        v-if="boxHasText(draft.kind)"
        class="border-t border-default"
      >
        <MarkdownField v-model="draft.markdown" />
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t border-default p-3">
        <UTooltip :text="saveHint">
          <span>
            <UButton
              icon="i-lucide-save"
              size="sm"
              :loading="saving"
              :disabled="Boolean(readOnlyHint) || Boolean(problem) || !unsaved"
              @click="emit('save')"
            >
              {{ t('editor.common.save') }}
            </UButton>
          </span>
        </UTooltip>
        <UTooltip :text="isNew ? t('editor.sidebar.discardHint') : (readOnlyHint ?? t('editor.sidebar.deleteHint'))">
          <span>
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              size="sm"
              :disabled="!isNew && Boolean(readOnlyHint)"
              @click="emit('delete')"
            >
              {{ isNew ? t('editor.sidebar.discard') : t('editor.common.delete') }}
            </UButton>
          </span>
        </UTooltip>
        <UButton
          color="neutral"
          variant="ghost"
          size="sm"
          class="ms-auto"
          @click="emit('toggle')"
        >
          {{ t('editor.sidebar.done') }}
        </UButton>
      </div>
    </div>
  </li>
</template>
