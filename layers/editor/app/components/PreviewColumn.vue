<script setup lang="ts">
// Right column of the editor: the post in the blog layout, in a selectable width.
defineProps<{
  draft: PostDraft
  // While the column border is being dragged, the iframe must not catch the mouse.
  inert?: boolean
}>()

const { t } = useI18n()

const view = ref<PreviewView>('post')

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
      <UFieldGroup size="xs">
        <UButton
          color="neutral"
          :variant="view === 'post' ? 'solid' : 'outline'"
          @click="view = 'post'"
        >
          {{ t('editor.preview.postPage') }}
        </UButton>
        <UButton
          color="neutral"
          :variant="view === 'list' ? 'solid' : 'outline'"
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
            :aria-label="deviceLabels[entry.key]"
            @click="device = entry.key"
          />
        </UTooltip>
      </UFieldGroup>
    </div>

    <div class="min-h-0 flex-1 p-3">
      <PreviewFrame
        :draft="draft"
        :view="view"
        :width="deviceWidth"
        :class="{ 'pointer-events-none': inert }"
      />
    </div>
  </section>
</template>
