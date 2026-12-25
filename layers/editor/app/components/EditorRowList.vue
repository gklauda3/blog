<script setup lang="ts" generic="T">
// A list of rows of the same shape that can be extended, shortened and
// re-sorted: the menu and the channels in the settings. The fields of a row
// come from the slot; this component brings the buttons around them.
const rows = defineModel<T[]>({ required: true })

const props = defineProps<{
  // An empty row for "Add".
  create: () => T
  addLabel: string
  emptyText: string
  // What a row is called in the names of its buttons and in announcements: "Menu entry 2: About".
  rowName: (row: T, index: number) => string
}>()

defineSlots<{
  default: (props: { row: T, index: number }) => unknown
}>()

const { t } = useI18n()
// Moves and removals are only visible; the announcer says them to screen readers.
const { polite: announce } = useAnnouncer()

const list = ref<HTMLElement>()
const addButton = ref<HTMLElement>()

function rowElement(index: number): HTMLElement | null {
  return list.value?.querySelector<HTMLElement>(`[data-row="${index}"]`) ?? null
}

async function add() {
  const index = rows.value.length
  rows.value = [...rows.value, props.create()]
  announce(t('editor.rowList.added', { position: index + 1 }))
  await nextTick()
  rowElement(index)?.querySelector<HTMLElement>('input')?.focus()
}

async function remove(index: number) {
  const removed = rows.value[index]
  rows.value = rows.value.filter((_row, position) => position !== index)
  if (removed !== undefined) announce(t('editor.rowList.removed', { name: props.rowName(removed, index) }))
  // The row with the focus is gone: go on at the one that took its place.
  await nextTick()
  focusAfterRemoval(list.value, '[data-row-remove]', index, addButton.value?.querySelector('button'))
}

/** One place up or down. The focus follows the row. */
async function move(index: number, direction: -1 | 1) {
  const target = index + direction
  const row = rows.value[index]
  const other = rows.value[target]
  if (row === undefined || other === undefined) return
  const next = [...rows.value]
  next[index] = other
  next[target] = row
  rows.value = next
  announce(t('editor.rowList.moved', { name: props.rowName(row, target), position: target + 1, total: next.length }))
  // At either end the button just used is disabled: take the one that still works.
  await nextTick()
  const element = rowElement(target)
  const same = element?.querySelector<HTMLButtonElement>(`[data-row-move="${direction}"]`)
  const opposite = element?.querySelector<HTMLButtonElement>(`[data-row-move="${-direction}"]`)
  ;(same && !same.disabled ? same : opposite)?.focus()
}
</script>

<template>
  <div>
    <p
      v-if="!rows.length"
      class="mb-3 text-muted"
    >
      {{ emptyText }}
    </p>
    <ol
      v-else
      ref="list"
      class="mb-3 grid gap-2.5"
    >
      <!-- Rows have no identity of their own, so the place is the key; the
           focus is moved along by hand above. -->
      <li
        v-for="(row, index) in rows"
        :key="index"
        :data-row="index"
        role="group"
        :aria-label="rowName(row, index)"
        class="flex flex-wrap items-start gap-2 rounded-md border border-default p-2.5"
      >
        <div class="grid min-w-0 flex-1 gap-2.5 sm:auto-cols-fr sm:grid-flow-col">
          <slot
            :row="row"
            :index="index"
          />
        </div>

        <!-- Level with the fields, which have a label line above them. -->
        <div class="flex items-center gap-0.5 sm:mt-6">
          <UTooltip :text="t('editor.rowList.moveUp')">
            <span class="inline-flex">
              <UButton
                icon="i-lucide-arrow-up"
                color="neutral"
                variant="ghost"
                size="sm"
                data-row-move="-1"
                :disabled="index === 0"
                :aria-label="t('editor.rowList.moveUpLabel', { name: rowName(row, index) })"
                @click="move(index, -1)"
              />
            </span>
          </UTooltip>
          <UTooltip :text="t('editor.rowList.moveDown')">
            <span class="inline-flex">
              <UButton
                icon="i-lucide-arrow-down"
                color="neutral"
                variant="ghost"
                size="sm"
                data-row-move="1"
                :disabled="index === rows.length - 1"
                :aria-label="t('editor.rowList.moveDownLabel', { name: rowName(row, index) })"
                @click="move(index, 1)"
              />
            </span>
          </UTooltip>
          <UTooltip :text="t('editor.rowList.remove')">
            <UButton
              icon="i-lucide-x"
              color="error"
              variant="ghost"
              size="sm"
              data-row-remove
              :aria-label="t('editor.rowList.removeLabel', { name: rowName(row, index) })"
              @click="remove(index)"
            />
          </UTooltip>
        </div>
      </li>
    </ol>

    <div ref="addButton">
      <UButton
        icon="i-lucide-plus"
        color="neutral"
        variant="outline"
        size="sm"
        @click="add"
      >
        {{ addLabel }}
      </UButton>
    </div>
  </div>
</template>
