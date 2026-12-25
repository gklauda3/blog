<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import type { SidebarBoxEntry } from '../../composables/useSidebarStore'

// The boxes of the sidebar, modelled on the widgets screen of WordPress: the
// kinds that can be added on one side, the sidebar with its boxes in order on
// the other. A box is edited in place; the order is collected and written for
// all boxes at once.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const toast = useToast()
// Where a box landed is only visible; the announcer says it to screen readers.
const { polite: announce } = useAnnouncer()
const { kinds, infoOf } = useSidebarKinds()

const store = useSidebarStore()
const { data: loaded, error } = await useAsyncData('admin-sidebar', () => store.listBoxes())

// The boxes in the order shown. Moving a box only changes this list; the
// `order` in the files follows with "Save order".
const boxes = ref<SidebarBoxEntry[]>(loaded.value ?? [])

const readOnlyHint = computed(() => store.canSave.value ? undefined : t('editor.post.saveHints.noRepository'))

function nameOf(entry: SidebarBoxEntry): string {
  const label = infoOf(entry.draft.kind).label
  const summary = entry.draft.heading || boxExcerpt(entry.draft.markdown)
  return summary ? `${label}: ${summary}` : label
}

function errorToast(title: string, error: unknown) {
  toast.add({
    title,
    description: error instanceof Error ? error.message : t('editor.common.unknownError'),
    color: 'error',
    icon: 'i-lucide-triangle-alert',
    duration: 0
  })
}

// --- One card open at a time -------------------------------------------------

const area = ref<HTMLElement>()
const openKey = ref<string>()

function cardElement(key: string): HTMLElement | null {
  return area.value?.querySelector<HTMLElement>(`[data-box-key="${CSS.escape(key)}"]`) ?? null
}

function toggle(entry: SidebarBoxEntry) {
  openKey.value = openKey.value === entry.key ? undefined : entry.key
}

// --- Adding ------------------------------------------------------------------

let newCount = 0

/** Adds a box of this kind at the end and opens it. It becomes a file with its first Save. */
async function addBox(kind: SidebarBoxKind) {
  const key = `new-${++newCount}`
  boxes.value.push({ key, draft: emptyBoxDraft(kind, 0), stored: null, saved: '' })
  openKey.value = key
  announce(t('editor.sidebar.added', { name: infoOf(kind).label, position: boxes.value.length }))
  await nextTick()
  const card = cardElement(key)
  card?.scrollIntoView({ block: 'nearest' })
  card?.querySelector<HTMLElement>('[data-box-first-field]')?.focus()
}

// --- Saving and deleting one box ---------------------------------------------

const savingKey = ref<string>()

/** Writes one box as one commit. A new box gets its file name and the last place in the files. */
async function saveBox(entry: SidebarBoxEntry) {
  if (savingKey.value || !store.canSave.value) return
  savingKey.value = entry.key
  const stems = boxes.value.flatMap(box => box.stored ? [box.stored.stem] : [])
  // What is typed while saving counts as unsaved again afterwards.
  const snapshot: SidebarBoxDraft = JSON.parse(JSON.stringify(entry.draft))
  if (!entry.stored) snapshot.order = Math.max(0, ...boxes.value.map(box => box.stored ? box.draft.order : 0)) + 1
  try {
    entry.stored = await store.saveBox(snapshot, entry.stored, stems)
    entry.draft.order = snapshot.order
    entry.saved = boxFingerprint(snapshot)
    toast.add({ title: t('editor.sidebar.saved', { name: nameOf(entry) }), description: t('editor.post.savedDescription'), color: 'success', icon: 'i-lucide-check' })
  } catch (error) {
    errorToast(t('editor.post.notSaved'), error)
  } finally {
    savingKey.value = undefined
  }
}

const deleteCandidate = ref<SidebarBoxEntry>()
const deleteOpen = ref(false)
const deleting = ref(false)

async function removeFromList(entry: SidebarBoxEntry) {
  const index = boxes.value.findIndex(box => box.key === entry.key)
  boxes.value = boxes.value.filter(box => box.key !== entry.key)
  if (openKey.value === entry.key) openKey.value = undefined
  // The card with the focus is gone: go on at the one that took its place,
  // or at the first "Add" if the sidebar is empty now.
  await nextTick()
  focusAfterRemoval(area.value, '[data-box-toggle]', index, document.querySelector<HTMLElement>('[data-box-add]'))
}

function askDelete(entry: SidebarBoxEntry) {
  // A box that was never saved has no file: it just goes, without a commit.
  if (!entry.stored) {
    announce(t('editor.sidebar.discarded', { name: nameOf(entry) }))
    removeFromList(entry)
    return
  }
  deleteCandidate.value = entry
  deleteOpen.value = true
}

async function confirmDelete() {
  const entry = deleteCandidate.value
  if (!entry?.stored || deleting.value) return
  deleting.value = true
  try {
    await store.deleteBox(entry.draft, entry.stored)
    deleteOpen.value = false
    // The toast is a live region: it also tells a screen reader that the box is gone.
    toast.add({ title: t('editor.sidebar.deleted', { name: nameOf(entry) }), description: t('editor.post.savedDescription'), color: 'success', icon: 'i-lucide-check' })
    await removeFromList(entry)
  } catch (error) {
    errorToast(t('editor.sidebar.deleteFailed'), error)
  } finally {
    deleting.value = false
  }
}

// --- Order -------------------------------------------------------------------

// The order in the files: by `order`, boxes with the same number by file name.
function fileOrder(entries: SidebarBoxEntry[]): string[] {
  return entries
    .filter(entry => entry.stored)
    .sort((a, b) => a.draft.order - b.draft.order || (a.stored?.stem ?? '').localeCompare(b.stored?.stem ?? ''))
    .map(entry => entry.key)
}
const shownOrder = computed(() => boxes.value.filter(entry => entry.stored).map(entry => entry.key))
const orderDirty = computed(() => shownOrder.value.join('\n') !== fileOrder(boxes.value).join('\n'))

function moveTo(from: number, to: number) {
  if (from === to || from < 0 || to < 0 || to >= boxes.value.length) return
  const next = [...boxes.value]
  const [moved] = next.splice(from, 1)
  if (!moved) return
  next.splice(to, 0, moved)
  boxes.value = next
  announce(t('editor.sidebar.moved', { name: nameOf(moved), position: to + 1, total: next.length }))
}

/** The arrow buttons: one place up or down. The focus stays with the box. */
async function moveBy(entry: SidebarBoxEntry, direction: -1 | 1) {
  const from = boxes.value.findIndex(box => box.key === entry.key)
  moveTo(from, from + direction)
  // Moving the card in the document can drop the focus, and at either end the
  // button just used is disabled: take the one that still works.
  await nextTick()
  const card = cardElement(entry.key)
  const same = card?.querySelector<HTMLButtonElement>(`[data-box-move="${direction}"]`)
  const other = card?.querySelector<HTMLButtonElement>(`[data-box-move="${-direction}"]`)
  ;(same && !same.disabled ? same : other)?.focus()
}

// Drag and drop with the mouse, on the browser's own events.
const dragKey = ref<string>()
const dropTarget = ref<{ key: string, mark: 'before' | 'after' }>()

function onDragStart(entry: SidebarBoxEntry, event: DragEvent) {
  dragKey.value = entry.key
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'move'
  // Firefox only starts a drag that carries data.
  event.dataTransfer.setData('text/plain', entry.key)
  const card = cardElement(entry.key)
  if (card) event.dataTransfer.setDragImage(card, 16, 16)
}

function onDragOver(entry: SidebarBoxEntry, event: DragEvent) {
  // Only boxes of this list are sorted here, not files or text from elsewhere.
  if (!dragKey.value) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  if (entry.key === dragKey.value) {
    dropTarget.value = undefined
    return
  }
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  dropTarget.value = { key: entry.key, mark: event.clientY < rect.top + rect.height / 2 ? 'before' : 'after' }
}

function onDrop(event: DragEvent) {
  if (!dragKey.value) return
  event.preventDefault()
  const target = dropTarget.value
  const from = boxes.value.findIndex(box => box.key === dragKey.value)
  if (target && from >= 0) {
    let to = boxes.value.findIndex(box => box.key === target.key) + (target.mark === 'after' ? 1 : 0)
    // Taking the box out first shifts everything behind it by one.
    if (from < to) to--
    moveTo(from, to)
  }
  onDragEnd()
}

function onDragEnd() {
  dragKey.value = undefined
  dropTarget.value = undefined
}

const savingOrder = ref(false)

/** Writes the order as ONE commit: the `order` of every file whose place changed. */
async function saveOrder() {
  if (savingOrder.value || !orderDirty.value || !store.canSave.value) return
  savingOrder.value = true
  const targets = boxes.value.filter(entry => entry.stored).map((entry, index) => ({ entry, order: index + 1 }))
  const changes = targets.flatMap(({ entry, order }) => entry.stored && entry.draft.order !== order ? [{ stored: entry.stored, order }] : [])
  try {
    const written = await store.saveOrder(changes)
    for (const { entry, order } of targets) {
      entry.draft.order = order
      entry.stored = written.find(file => file.stem === entry.stored?.stem) ?? entry.stored
    }
    toast.add({ title: t('editor.sidebar.orderSaved'), description: t('editor.post.savedDescription'), color: 'success', icon: 'i-lucide-check' })
  } catch (error) {
    errorToast(t('editor.sidebar.orderNotSaved'), error)
  } finally {
    savingOrder.value = false
  }
}

/** Puts the boxes back into the order of the files; boxes without a file stay at the end. */
function resetOrder() {
  const order = fileOrder(boxes.value)
  const stored = order.flatMap(key => boxes.value.filter(entry => entry.key === key))
  boxes.value = [...stored, ...boxes.value.filter(entry => !entry.stored)]
  announce(t('editor.sidebar.orderReset'))
}

const orderHint = computed(() => {
  if (readOnlyHint.value) return readOnlyHint.value
  if (!orderDirty.value) return t('editor.sidebar.orderClean')
  return t('editor.sidebar.orderCommit')
})

// --- Unsaved work ------------------------------------------------------------

const unsavedBoxes = computed(() => boxes.value.some(entry => !entry.stored || boxFingerprint(entry.draft) !== entry.saved))
const hasUnsaved = computed(() => store.canSave.value && (orderDirty.value || unsavedBoxes.value))

useEventListener('beforeunload', (event: BeforeUnloadEvent) => {
  if (hasUnsaved.value) event.preventDefault()
})
onBeforeRouteLeave(() => {
  if (hasUnsaved.value && !window.confirm(t('editor.post.confirmLeave'))) return false
})

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.sidebar') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.common.sidebar')">
    <ViewOnlyNotice />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('editor.sidebar.loadFailed')"
      :description="error.message"
    />

    <!-- In the document the sidebar comes first, so that it is on top when
         the columns stack; on wide screens the kinds stand on the left, as
         the available widgets do in WordPress. -->
    <div
      v-else
      class="grid items-start gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"
    >
      <section
        class="min-w-0 lg:order-2"
        aria-labelledby="sidebar-area-heading"
      >
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <h2
            id="sidebar-area-heading"
            class="text-base font-semibold text-highlighted"
          >
            {{ t('editor.sidebar.area') }}
          </h2>
          <!-- Text and icon, not a colour alone, say that the order is not written yet. -->
          <UBadge
            v-if="orderDirty"
            color="warning"
            variant="subtle"
            icon="i-lucide-circle-dot"
            role="status"
          >
            {{ t('editor.sidebar.orderUnsaved') }}
          </UBadge>

          <div class="ms-auto flex items-center gap-2">
            <UButton
              v-if="orderDirty"
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-undo-2"
              :disabled="savingOrder"
              @click="resetOrder"
            >
              {{ t('editor.sidebar.resetOrder') }}
            </UButton>
            <UTooltip :text="orderHint">
              <span>
                <UButton
                  icon="i-lucide-save"
                  size="sm"
                  :loading="savingOrder"
                  :disabled="Boolean(readOnlyHint) || !orderDirty"
                  @click="saveOrder"
                >
                  {{ t('editor.sidebar.saveOrder') }}
                </UButton>
              </span>
            </UTooltip>
          </div>
        </div>

        <p class="mb-3 text-muted">
          {{ t('editor.sidebar.areaHelp') }}
        </p>

        <p
          v-if="!boxes.length"
          class="rounded-md border border-dashed border-default p-6 text-center text-muted"
        >
          {{ t('editor.sidebar.empty') }}
        </p>
        <ol
          v-else
          ref="area"
          class="grid gap-2.5"
          @drop="onDrop"
        >
          <SidebarBoxCard
            v-for="(entry, index) in boxes"
            :key="entry.key"
            v-model:draft="entry.draft"
            :entry="entry"
            :open="openKey === entry.key"
            :position="index + 1"
            :total="boxes.length"
            :saving="savingKey === entry.key"
            :read-only-hint="readOnlyHint"
            :drop-mark="dropTarget?.key === entry.key ? dropTarget.mark : undefined"
            :class="{ 'opacity-50': dragKey === entry.key }"
            @toggle="toggle(entry)"
            @save="saveBox(entry)"
            @delete="askDelete(entry)"
            @move="moveBy(entry, $event)"
            @drag-start="onDragStart(entry, $event)"
            @drag-end="onDragEnd"
            @dragover="onDragOver(entry, $event)"
          />
        </ol>
      </section>

      <section
        class="min-w-0 lg:order-1"
        aria-labelledby="sidebar-kinds-heading"
      >
        <h2
          id="sidebar-kinds-heading"
          class="mb-3 text-base font-semibold text-highlighted"
        >
          {{ t('editor.sidebar.available') }}
        </h2>
        <p class="mb-3 text-muted">
          {{ t('editor.sidebar.availableHelp') }}
        </p>
        <ul class="grid gap-2.5">
          <li
            v-for="info in kinds"
            :key="info.kind"
            class="flex items-start gap-3 rounded-md border border-default bg-default p-3"
          >
            <UIcon
              :name="info.icon"
              class="mt-0.5 size-5 shrink-0 text-muted"
            />
            <div class="min-w-0 flex-1">
              <h3 class="font-medium text-highlighted">
                {{ info.label }}
              </h3>
              <p class="text-muted">
                {{ info.description }}
              </p>
            </div>
            <UTooltip :text="readOnlyHint ?? t('editor.sidebar.addHint')">
              <span>
                <UButton
                  icon="i-lucide-plus"
                  color="neutral"
                  variant="outline"
                  size="sm"
                  data-box-add
                  :disabled="Boolean(readOnlyHint)"
                  :aria-label="t('editor.sidebar.addLabel', { name: info.label })"
                  @click="addBox(info.kind)"
                >
                  {{ t('editor.sidebar.add') }}
                </UButton>
              </span>
            </UTooltip>
          </li>
        </ul>
      </section>
    </div>

    <ConfirmDeleteModal
      v-model:open="deleteOpen"
      :title="t('editor.sidebar.confirmDeleteTitle')"
      :description="t('editor.sidebar.confirmDelete', { name: deleteCandidate ? nameOf(deleteCandidate) : '' })"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </AdminPanel>
</template>
