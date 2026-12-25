<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import type { MediaItem, MediaUsage } from '../composables/useMediaStore'

// The media library: grid of all images with search, month filter, upload and
// a detail column. The same component carries the page and the picker dialog.
const props = defineProps<{
  // Picker mode: the detail column offers "Use".
  selectable?: boolean
}>()

const emit = defineEmits<{
  select: [item: MediaItem]
}>()

const media = useMediaStore()
const toast = useToast()
const { t } = useI18n()
const language = useInterfaceLanguage()

const ALL_MONTHS = 'all'
const search = ref('')
const month = ref(ALL_MONTHS)
const selected = ref<MediaItem>()

const monthItems = computed(() => {
  const months = [...new Set(media.items.value.map(item => item.month).filter(Boolean))].sort().reverse()
  return [{ label: t('editor.media.allMonths'), value: ALL_MONTHS }, ...months.map(value => ({ label: monthLabel(value, language.value), value }))]
})

const visible = computed(() => {
  const term = search.value.trim().toLowerCase()
  return media.items.value.filter(item =>
    (month.value === ALL_MONTHS || item.month === month.value)
    && (!term || item.path.toLowerCase().includes(term))
  )
})

// Grid: the aspect ratios are not in the file tree of GitHub. Every loaded
// image reports its own. Distribution, however, follows a state that only
// catches up once no image has been added for a while: otherwise the tiles
// would jump into other columns with every single image.
const THUMB_COLUMN_WIDTH = 150
const ASSUMED_RATIO = 0.75
const RELAYOUT_DELAY_MS = 400

const ratios = reactive(new Map<string, number>())
const settledRatios = shallowRef(new Map<string, number>())
const relayoutSoon = useDebounceFn(() => {
  settledRatios.value = new Map(ratios)
}, RELAYOUT_DELAY_MS)

function ratioOf(item: MediaItem): number {
  return settledRatios.value.get(item.path) ?? ASSUMED_RATIO
}

function onThumbLoad(item: MediaItem, event: Event) {
  const image = event.target as HTMLImageElement
  if (!image.naturalWidth || ratios.has(item.path)) return
  ratios.set(item.path, image.naturalHeight / image.naturalWidth)
  relayoutSoon()
}

const loadError = ref('')
async function reload(force = false) {
  loadError.value = ''
  try {
    await media.load(force)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : t('editor.common.unknownError')
  }
}
onMounted(() => reload())

// Upload: via the button or by dropping onto the media library.
const fileInput = ref<HTMLInputElement>()
const uploading = ref<{ current: number, total: number }>()
const dropActive = ref(false)

async function upload(files: File[]) {
  const images = files.filter(file => file.type.startsWith('image/'))
  if (!images.length || uploading.value) return
  uploading.value = { current: 0, total: images.length }
  try {
    const added = await media.upload(images, (done, total) => {
      uploading.value = { current: Math.min(done + 1, total), total }
    })
    month.value = ALL_MONTHS
    search.value = ''
    selected.value = added[0]
    toast.add({
      title: t('editor.media.uploaded', { count: added.length }, added.length),
      color: 'success',
      icon: 'i-lucide-check'
    })
  } catch (error) {
    toast.add({
      title: t('editor.media.uploadFailed'),
      description: error instanceof Error ? error.message : t('editor.common.unknownError'),
      color: 'error',
      icon: 'i-lucide-triangle-alert',
      duration: 0
    })
  } finally {
    uploading.value = undefined
  }
}

function onPick(event: Event) {
  const input = event.target as HTMLInputElement
  upload([...(input.files ?? [])])
  input.value = ''
}

function onDrop(event: DragEvent) {
  dropActive.value = false
  upload([...(event.dataTransfer?.files ?? [])])
}

// Detail: dimensions come from the loaded image, the usage on demand.
const dimensions = ref('')
const usage = ref<MediaUsage[]>()
const usageLoading = ref(false)
const confirmDelete = ref(false)
const deleting = ref(false)

watch(selected, () => {
  dimensions.value = ''
  usage.value = undefined
  confirmDelete.value = false
})

function onDetailLoad(event: Event) {
  const image = event.target as HTMLImageElement
  dimensions.value = `${image.naturalWidth} × ${image.naturalHeight} px`
}

async function loadUsage() {
  if (!selected.value || usageLoading.value) return
  usageLoading.value = true
  try {
    usage.value = await media.usage(selected.value)
  } catch (error) {
    toast.add({ title: t('editor.media.usageFailed'), description: error instanceof Error ? error.message : '', color: 'error' })
  } finally {
    usageLoading.value = false
  }
}

// Before deleting, the media library shows where the image is still used.
async function askDelete() {
  await loadUsage()
  if (usage.value) confirmDelete.value = true
}

async function remove() {
  if (!selected.value || deleting.value) return
  deleting.value = true
  try {
    await media.remove(selected.value)
    toast.add({ title: t('editor.media.deleted'), color: 'success', icon: 'i-lucide-check' })
    selected.value = undefined
  } catch (error) {
    toast.add({
      title: t('editor.media.deleteFailed'),
      description: error instanceof Error ? error.message : t('editor.common.unknownError'),
      color: 'error',
      duration: 0
    })
  } finally {
    deleting.value = false
  }
}

async function copyUrl() {
  if (!selected.value) return
  await navigator.clipboard.writeText(selected.value.url)
  toast.add({ title: t('editor.media.urlCopied'), icon: 'i-lucide-check' })
}
</script>

<template>
  <div
    class="relative flex min-h-0 flex-1 flex-col lg:flex-row"
    @dragover.prevent="dropActive = true"
    @dragleave.self="dropActive = false"
    @drop.prevent="onDrop"
  >
    <div class="flex min-h-0 min-w-0 flex-1 flex-col">
      <div class="flex flex-wrap items-center gap-2 border-b border-default px-3 py-2">
        <UInput
          v-model="search"
          icon="i-lucide-search"
          :placeholder="t('editor.media.search')"
          :aria-label="t('editor.media.searchLabel')"
          size="sm"
          class="min-w-40 flex-1"
        />
        <USelect
          v-model="month"
          :items="monthItems"
          size="sm"
          class="w-44"
          :aria-label="t('editor.media.month')"
        />
        <UButton
          icon="i-lucide-refresh-cw"
          color="neutral"
          variant="ghost"
          size="sm"
          :title="t('editor.media.reload')"
          :aria-label="t('editor.media.reload')"
          :loading="media.loading.value"
          @click="reload(true)"
        />
        <UButton
          icon="i-lucide-upload"
          size="sm"
          :loading="Boolean(uploading)"
          :disabled="!media.available.value"
          @click="fileInput?.click()"
        >
          {{ uploading ? t('editor.media.uploading', uploading) : t('editor.media.upload') }}
        </UButton>
        <input
          ref="fileInput"
          type="file"
          multiple
          :accept="MEDIA_ACCEPT"
          class="hidden"
          @change="onPick"
        >
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto p-3">
        <UAlert
          v-if="!media.available.value"
          color="warning"
          variant="subtle"
          icon="i-lucide-info"
          :title="t('editor.media.needsRepository')"
          :description="t('editor.media.needsRepositoryDescription')"
        />
        <UAlert
          v-else-if="loadError"
          color="error"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          :title="t('editor.media.loadFailed')"
          :description="loadError"
        />
        <p
          v-else-if="media.loaded.value && !visible.length"
          class="p-8 text-center text-muted"
        >
          {{ media.items.value.length ? t('editor.media.noMatch') : t('editor.media.empty') }}
        </p>
        <MasonryGrid
          v-else
          :items="visible"
          :column-width="THUMB_COLUMN_WIDTH"
          :gap="8"
          :item-key="item => item.path"
          :ratio-of="ratioOf"
        >
          <template #default="{ item }">
            <button
              type="button"
              class="block w-full overflow-hidden rounded-md border bg-elevated outline-primary focus-visible:outline-2"
              :class="selected?.path === item.path ? 'border-primary ring-2 ring-primary' : 'border-default hover:border-accented'"
              :title="item.name"
              :aria-pressed="selected?.path === item.path"
              data-media-thumb
              @click="selected = item"
              @dblclick="selectable && emit('select', item)"
            >
              <!-- Until the image has loaded, an assumed aspect ratio keeps the space free. -->
              <img
                :src="item.url"
                :alt="item.name"
                loading="lazy"
                class="block w-full"
                :style="{ aspectRatio: ratios.has(item.path) ? undefined : '4 / 3' }"
                @load="onThumbLoad(item, $event)"
              >
            </button>
          </template>
        </MasonryGrid>
      </div>
    </div>

    <aside
      v-if="selected"
      class="flex max-h-[50%] shrink-0 flex-col gap-3 overflow-y-auto border-t border-default p-3 lg:max-h-none lg:w-72 lg:border-t-0 lg:border-l"
      :aria-label="t('editor.media.details')"
    >
      <img
        :key="selected.path"
        :src="selected.url"
        :alt="selected.name"
        class="max-h-56 w-full rounded-md border border-default bg-elevated object-contain"
        @load="onDetailLoad"
      >

      <div>
        <p class="font-medium break-all">
          {{ selected.name }}
        </p>
        <p class="text-muted">
          {{ [dimensions, formatBytes(selected.size, language), selected.month && monthLabel(selected.month, language)].filter(Boolean).join(' · ') }}
        </p>
      </div>

      <UFormField :label="t('editor.media.url')">
        <UFieldGroup class="w-full">
          <UInput
            :model-value="selected.url"
            readonly
            size="sm"
            class="min-w-0 flex-1"
          />
          <UButton
            icon="i-lucide-copy"
            color="neutral"
            variant="outline"
            size="sm"
            :title="t('editor.media.copyUrl')"
            :aria-label="t('editor.media.copyUrl')"
            @click="copyUrl"
          />
        </UFieldGroup>
      </UFormField>

      <UButton
        v-if="props.selectable"
        icon="i-lucide-check"
        block
        @click="emit('select', selected)"
      >
        {{ t('editor.media.select') }}
      </UButton>

      <div>
        <UButton
          v-if="!usage"
          color="neutral"
          variant="link"
          size="sm"
          class="px-0"
          :loading="usageLoading"
          @click="loadUsage"
        >
          {{ t('editor.media.whereUsed') }}
        </UButton>
        <template v-else>
          <p class="font-medium">
            {{ usage.length ? t('editor.media.usedIn') : t('editor.media.unused') }}
          </p>
          <ul class="list-disc pl-5 text-muted">
            <li
              v-for="entry in usage"
              :key="entry.file"
              :title="entry.file"
            >
              {{ entry.title }}
            </li>
          </ul>
        </template>
      </div>

      <div class="mt-auto">
        <UButton
          v-if="!confirmDelete"
          icon="i-lucide-trash"
          color="error"
          variant="ghost"
          size="sm"
          :loading="usageLoading"
          @click="askDelete"
        >
          {{ t('editor.media.askDelete') }}
        </UButton>
        <div
          v-else
          class="rounded-md border border-error/40 p-2"
        >
          <p class="mb-2">
            {{ usage?.length
              ? t('editor.media.confirmDeleteUsed', { count: usage.length }, usage.length)
              : t('editor.media.confirmDelete') }}
          </p>
          <div class="flex gap-2">
            <UButton
              color="error"
              size="sm"
              :loading="deleting"
              @click="remove"
            >
              {{ t('editor.common.delete') }}
            </UButton>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              @click="confirmDelete = false"
            >
              {{ t('editor.common.cancel') }}
            </UButton>
          </div>
        </div>
      </div>
    </aside>

    <div
      v-if="dropActive"
      class="pointer-events-none absolute inset-0 z-10 grid place-items-center border-2 border-dashed border-primary bg-default/80 text-lg font-medium"
    >
      {{ t('editor.media.dropHere') }}
    </div>
  </div>
</template>
