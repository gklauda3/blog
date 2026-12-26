<script setup lang="ts">
// Right column of the editor: the post or the page in the blog layout, in a
// selectable width.
const props = defineProps<{
  // A post draft or a page draft; a post can also be shown as a list entry.
  subject: { kind: 'post', draft: PostDraft } | { kind: 'page', draft: PageDraft }
  // While the column border is being dragged, the iframe must not catch the mouse.
  inert?: boolean
}>()

const { t } = useI18n()

const view = ref<PreviewView>('post')

const content = computed<PreviewContent>(() => props.subject.kind === 'post'
  ? { kind: 'post', view: view.value, draft: props.subject.draft }
  : { kind: 'page', draft: props.subject.draft })

// The list shows a post up to its excerpt marker. Without one it shows the
// whole text, and the two views then differ only in categories and tags.
const listShowsAll = computed(() => props.subject.kind === 'post' && view.value === 'list' && !/<!--\s*more\s*-->/.test(props.subject.draft.markdown))

const DEVICES = [
  { key: 'phone', icon: 'i-lucide-smartphone', width: 375 },
  { key: 'tablet', icon: 'i-lucide-tablet', width: 768 },
  { key: 'desktop', icon: 'i-lucide-monitor', width: 1100 }
] as const
type DeviceKey = typeof DEVICES[number]['key']

const deviceLabels = computed<Record<DeviceKey, string>>(() => ({
  phone: t('editor.preview.devices.phone'),
  tablet: t('editor.preview.devices.tablet'),
  desktop: t('editor.preview.devices.desktop')
}))
const device = ref<DeviceKey>('desktop')
const deviceWidth = computed(() => DEVICES.find(entry => entry.key === device.value)?.width ?? 1100)
</script>

<template>
  <section
    class="flex min-h-0 min-w-0 flex-1 flex-col bg-elevated"
    :aria-label="t('editor.common.preview')"
  >
    <div class="flex flex-wrap items-center gap-2 border-b border-default bg-default px-3 py-2">
      <UFieldGroup
        v-if="subject.kind === 'post'"
        size="xs"
      >
        <UButton
          color="neutral"
          :variant="view === 'post' ? 'solid' : 'outline'"
          :aria-pressed="view === 'post'"
          @click="view = 'post'"
        >
          {{ t('editor.preview.postPage') }}
        </UButton>
        <UButton
          color="neutral"
          :variant="view === 'list' ? 'solid' : 'outline'"
          :aria-pressed="view === 'list'"
          @click="view = 'list'"
        >
          {{ t('editor.preview.inList') }}
        </UButton>
      </UFieldGroup>

      <UFieldGroup
        size="xs"
        class="ml-auto"
      >
        <UTooltip
          v-for="entry in DEVICES"
          :key="entry.key"
          :text="t('editor.preview.deviceWidth', { label: deviceLabels[entry.key], width: entry.width })"
        >
          <UButton
            color="neutral"
            :variant="device === entry.key ? 'solid' : 'outline'"
            :icon="entry.icon"
            :aria-label="t('editor.preview.deviceWidth', { label: deviceLabels[entry.key], width: entry.width })"
            :aria-pressed="device === entry.key"
            @click="device = entry.key"
          />
        </UTooltip>
      </UFieldGroup>
    </div>

    <p
      v-if="listShowsAll"
      role="status"
      class="flex items-start gap-2 border-b border-default px-3 py-2 text-muted"
    >
      <UIcon
        name="i-lucide-scissors"
        class="mt-0.5 size-4 shrink-0"
      />
      {{ t('editor.preview.noExcerptMarker') }}
    </p>

    <div class="min-h-0 flex-1 p-3">
      <PreviewFrame
        :content="content"
        :width="deviceWidth"
        :class="{ 'pointer-events-none': inert }"
      />
    </div>
  </section>
</template>
