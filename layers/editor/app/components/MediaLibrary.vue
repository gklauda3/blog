<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import type { MediaItem, MediaUsage } from '../composables/useMediaStore'

// The media library: grid of all images with search, month filter, upload and
// a detail column. The same component carries the page and the picker dialog.
const props = defineProps<{
  // Picker mode: the detail column offers "Use".
  selectable?: boolean
  // Only images: for a field that needs one (thumbnail, header image).
  imagesOnly?: boolean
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
// 'all', 'image' or 'file' (documents and audio).
const kind = ref<'all' | 'image' | 'file'>('all')
const kindItems = computed(() => [
  { label: t('editor.media.kind.all'), value: 'all' },
  { label: t('editor.media.kind.images'), value: 'image' },
  { label: t('editor.media.kind.files'), value: 'file' }
])
const isImage = (item: MediaItem) => item.kind === 'image'
const fileIcon = (item: MediaItem) => item.kind === 'audio' ? 'i-lucide-file-audio' : item.type === 'application/pdf' ? 'i-lucide-file-text' : 'i-lucide-file-key'
const selected = ref<MediaItem>()

const monthItems = computed(() => {
  const months = [...new Set(media.items.value.map(item => item.month).filter(Boolean))].sort().reverse()
  return [{ label: t('editor.media.allMonths'), value: ALL_MONTHS }, ...months.map(value => ({ label: monthLabel(value, language.value), value }))]
})

const visible = computed(() => {
  const term = search.value.trim().toLowerCase()
  return media.items.value.filter(item =>
    (month.value === ALL_MONTHS || item.month === month.value)
    && (!props.imagesOnly || isImage(item))
    && (kind.value === 'all' || (kind.value === 'image') === isImage(item))
    && (!term || item.path.toLowerCase().includes(term))
  )
})

// A library holds thousands of files, and a browser that draws them all at
// once runs out of memory. So only a page of them is drawn, and more on
// request. Search and filters still work on all files.
const PAGE_SIZE = 60
const drawnCount = ref(PAGE_SIZE)
const drawn = computed(() => visible.value.slice(0, drawnCount.value))
watch([search, month, kind], () => {
  drawnCount.value = PAGE_SIZE
})
const moreButton = useTemplateRef<HTMLElement>('moreButton')
async function showMore() {
  const first = drawnCount.value
  drawnCount.value += PAGE_SIZE
  // The keyboard goes on where the new files start.
  await nextTick()
  const thumbs = moreButton.value?.closest('[data-media-wall]')?.querySelectorAll<HTMLElement>('[data-media-thumb]')
  thumbs?.[first]?.focus({ preventScroll: true })
}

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
// Recommended and preselected: only a file meant for download in its own
// size (a print template, a map) should be stored as it is.
const limitSize = ref(true)

async function upload(files: File[]) {
  // What the media library does not know is passed on too: the upload names the file it refuses.
  const images = files.filter(file => file.size > 0)
  if (!images.length || uploading.value) return
  uploading.value = { current: 0, total: images.length }
  try {
    const added = await media.upload(images, { limit: limitSize.value }, (done, total) => {
      uploading.value = { current: Math.min(done + 1, total), total }
    })
    month.value = ALL_MONTHS
    search.value = ''
    drawnCount.value = PAGE_SIZE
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

// Cleaning up: a batch of files that no text refers to, to look through and
// remove in one go. The batch is small on purpose: it can be checked by eye.
const CLEANUP_BATCH = 25
const cleanup = ref<{ items: MediaItem[], more: boolean, picked: Set<string> }>()
const cleanupBusy = ref(false)
const cleanupConfirm = ref(false)
const cleanupHeading = ref<HTMLElement>()
// Seen in this round and not removed: the next batch leaves them out.
const cleanupKept = new Set<string>()

const pickedCount = computed(() => cleanup.value?.picked.size ?? 0)
const shown = computed(() => cleanup.value ? cleanup.value.items : drawn.value)

async function searchUnused() {
  if (cleanupBusy.value) return
  cleanupBusy.value = true
  cleanupConfirm.value = false
  try {
    const result = await media.findUnused(CLEANUP_BATCH, cleanupKept)
    selected.value = undefined
    cleanup.value = { items: result.unused, more: result.more, picked: new Set(result.unused.map(item => item.path)) }
    // The result replaces the grid: the heading takes the focus and says so.
    await nextTick()
    cleanupHeading.value?.focus()
  } catch (error) {
    toast.add({
      title: t('editor.media.cleanup.failed'),
      description: error instanceof Error ? error.message : t('editor.common.unknownError'),
      color: 'error',
      duration: 0
    })
  } finally {
    cleanupBusy.value = false
  }
}

function startCleanup() {
  cleanupKept.clear()
  searchUnused()
}

function closeCleanup() {
  cleanup.value = undefined
  cleanupConfirm.value = false
  selected.value = undefined
}

function togglePick(item: MediaItem, on: boolean) {
  if (!cleanup.value) return
  if (on) cleanup.value.picked.add(item.path)
  else cleanup.value.picked.delete(item.path)
  cleanupConfirm.value = false
}

function keepShown() {
  for (const item of cleanup.value?.items ?? []) cleanupKept.add(item.path)
}

async function skipBatch() {
  keepShown()
  await searchUnused()
}

async function removePicked() {
  const state = cleanup.value
  if (!state || cleanupBusy.value) return
  cleanupBusy.value = true
  try {
    const result = await media.removeUnused(state.items.filter(item => state.picked.has(item.path)))
    // What stayed, by choice or because a text refers to it by now, is not offered again.
    keepShown()
    toast.add({
      title: t('editor.media.cleanup.removed', { count: result.removed.length }, result.removed.length),
      description: result.kept.length ? t('editor.media.cleanup.stillUsed', { count: result.kept.length }, result.kept.length) : undefined,
      color: 'success',
      icon: 'i-lucide-check'
    })
  } catch (error) {
    toast.add({
      title: t('editor.media.deleteFailed'),
      description: error instanceof Error ? error.message : t('editor.common.unknownError'),
      color: 'error',
      duration: 0
    })
    return
  } finally {
    cleanupBusy.value = false
  }
  await searchUnused()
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
        <USelect
          v-if="!props.imagesOnly"
          v-model="kind"
          :items="kindItems"
          size="sm"
          class="w-32"
          :aria-label="t('editor.media.kind.label')"
        />
        <UButton
          v-if="!props.selectable"
          icon="i-lucide-brush-cleaning"
          color="neutral"
          variant="outline"
          size="sm"
          :loading="cleanupBusy && !cleanup"
          :disabled="!media.available.value || Boolean(cleanup) || Boolean(uploading)"
          data-cleanup-start
          @click="startCleanup"
        >
          {{ t('editor.media.cleanup.start') }}
        </UButton>
        <UCheckbox
          v-model="limitSize"
          :label="t('editor.media.limit', { size: MEDIA_MAX_EDGE })"
          :description="t('editor.media.limitHelp')"
          :disabled="Boolean(uploading)"
        >
          <template #label>
            {{ t('editor.media.limit', { size: MEDIA_MAX_EDGE }) }}
            <UBadge
              color="neutral"
              variant="subtle"
              size="sm"
              class="ms-1"
            >
              {{ t('editor.media.recommended') }}
            </UBadge>
          </template>
        </UCheckbox>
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

      <div
        class="min-h-0 flex-1 overflow-y-auto p-3"
        data-media-wall
      >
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
        <section
          v-else-if="cleanup"
          class="mb-3 rounded-md border border-default bg-elevated/50 p-3"
          aria-labelledby="media-cleanup-heading"
          data-cleanup
        >
          <h2
            id="media-cleanup-heading"
            ref="cleanupHeading"
            tabindex="-1"
            class="font-medium outline-none"
          >
            {{ cleanup.items.length
              ? t('editor.media.cleanup.title', { count: cleanup.items.length }, cleanup.items.length)
              : t('editor.media.cleanup.none') }}
          </h2>
          <p
            v-if="cleanup.items.length"
            class="text-muted"
          >
            {{ t('editor.media.cleanup.help', { limit: CLEANUP_BATCH }) }}
            <template v-if="cleanup.more">
              {{ t('editor.media.cleanup.more') }}
            </template>
          </p>
          <p
            v-if="cleanupConfirm"
            class="mt-2 font-medium"
            role="alert"
          >
            {{ t('editor.media.cleanup.confirm', { count: pickedCount }, pickedCount) }}
          </p>
          <div class="mt-2 flex flex-wrap gap-2">
            <template v-if="cleanup.items.length">
              <UButton
                v-if="!cleanupConfirm"
                icon="i-lucide-trash"
                color="error"
                size="sm"
                :disabled="!pickedCount || cleanupBusy"
                data-cleanup-remove
                @click="cleanupConfirm = true"
              >
                {{ t('editor.media.cleanup.remove', { count: pickedCount }, pickedCount) }}
              </UButton>
              <template v-else>
                <UButton
                  color="error"
                  size="sm"
                  :loading="cleanupBusy"
                  data-cleanup-confirm
                  @click="removePicked"
                >
                  {{ t('editor.common.delete') }}
                </UButton>
                <UButton
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  :disabled="cleanupBusy"
                  @click="cleanupConfirm = false"
                >
                  {{ t('editor.common.cancel') }}
                </UButton>
              </template>
              <UButton
                v-if="cleanup.more && !cleanupConfirm"
                icon="i-lucide-skip-forward"
                color="neutral"
                variant="outline"
                size="sm"
                :loading="cleanupBusy"
                @click="skipBatch"
              >
                {{ t('editor.media.cleanup.skip') }}
              </UButton>
            </template>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              :disabled="cleanupBusy"
              data-cleanup-close
              @click="closeCleanup"
            >
              {{ t('editor.media.cleanup.close') }}
            </UButton>
          </div>
        </section>
        <p
          v-else-if="media.loaded.value && !visible.length"
          class="p-8 text-center text-muted"
        >
          {{ media.items.value.length ? t('editor.media.noMatch') : t('editor.media.empty') }}
        </p>
        <MasonryGrid
          v-if="media.available.value && !loadError && shown.length"
          :items="shown"
          :column-width="THUMB_COLUMN_WIDTH"
          :gap="8"
          :item-key="item => item.path"
          :ratio-of="ratioOf"
        >
          <template #default="{ item }">
            <div class="relative">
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
                  v-if="isImage(item)"
                  :src="item.thumb ?? item.url"
                  :alt="item.name"
                  loading="lazy"
                  class="block w-full"
                  :style="{ aspectRatio: ratios.has(item.path) ? undefined : '4 / 3' }"
                  @load="onThumbLoad(item, $event)"
                >
                <!-- A document or an audio file has no picture: symbol and name. -->
                <span
                  v-else
                  class="flex aspect-[4/3] flex-col items-center justify-center gap-1 p-2 text-center"
                >
                  <UIcon
                    :name="fileIcon(item)"
                    class="size-8 text-muted"
                    aria-hidden="true"
                  />
                  <span class="line-clamp-2 text-xs break-all">{{ item.name }}</span>
                </span>
              </button>
              <UCheckbox
                v-if="cleanup"
                :model-value="cleanup.picked.has(item.path)"
                :aria-label="t('editor.media.cleanup.pick', { name: item.name })"
                class="absolute top-1 left-1 rounded bg-default/90 p-1"
                data-cleanup-pick
                @update:model-value="togglePick(item, $event === true)"
              />
            </div>
          </template>
        </MasonryGrid>
        <div
          v-if="media.available.value && !loadError && !cleanup && visible.length > PAGE_SIZE"
          class="flex flex-col items-center gap-2 p-4"
        >
          <p
            class="text-sm text-muted"
            role="status"
          >
            {{ t('editor.media.shownCount', { shown: drawn.length, total: visible.length }) }}
          </p>
          <div
            v-if="drawn.length < visible.length"
            ref="moreButton"
          >
            <UButton
              color="neutral"
              variant="subtle"
              icon="i-lucide-chevrons-down"
              data-media-more
              @click="showMore"
            >
              {{ t('editor.media.showMore') }}
            </UButton>
          </div>
        </div>
      </div>
    </div>

    <aside
      v-if="selected"
      class="flex max-h-[50%] shrink-0 flex-col gap-3 overflow-y-auto border-t border-default p-3 lg:max-h-none lg:w-72 lg:border-t-0 lg:border-l"
      :aria-label="t('editor.media.details')"
    >
      <span
        v-if="!isImage(selected)"
        class="flex h-32 w-full items-center justify-center rounded-md border border-default bg-elevated"
      >
        <UIcon
          :name="fileIcon(selected)"
          class="size-12 text-muted"
          aria-hidden="true"
        />
      </span>
      <img
        v-else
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
