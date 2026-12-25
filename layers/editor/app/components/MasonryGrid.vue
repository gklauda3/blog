<script setup lang="ts" generic="T">
import { useElementSize } from '@vueuse/core'

// Masonry grid: items of different heights in columns of equal width.
// Each item goes in turn into the column that is currently the lowest. That
// keeps the order from the top left on, unlike CSS columns, which first fill
// the first column from top to bottom.
const props = withDefaults(defineProps<{
  items: T[]
  itemKey: (item: T) => string
  /** Height of an item in relation to its width. Without it every item counts the same. */
  ratioOf?: (item: T) => number
  /** Minimum width of a column in pixels */
  columnWidth?: number
  /** Gap between columns and items in pixels */
  gap?: number
}>(), {
  ratioOf: undefined,
  columnWidth: 200,
  gap: 8
})

defineSlots<{ default: (props: { item: T }) => unknown }>()

const wall = useTemplateRef<HTMLElement>('wall')
const { width } = useElementSize(wall)

const columnCount = computed(() =>
  Math.max(1, Math.floor((width.value + props.gap) / (props.columnWidth + props.gap)))
)

const columns = computed(() => {
  const result = Array.from({ length: columnCount.value }, (): T[] => [])
  const heights = result.map(() => 0)
  for (const item of props.items) {
    const lowest = heights.indexOf(Math.min(...heights))
    result[lowest]!.push(item)
    heights[lowest]! += props.ratioOf?.(item) ?? 1
  }
  return result
})
</script>

<template>
  <div
    ref="wall"
    class="flex items-start"
    :style="{ gap: `${gap}px` }"
  >
    <!-- Only once the width is known: otherwise everything would briefly be in one column. -->
    <template v-if="width > 0">
      <div
        v-for="(column, index) in columns"
        :key="index"
        class="flex min-w-0 flex-1 flex-col"
        :style="{ gap: `${gap}px` }"
      >
        <template
          v-for="item in column"
          :key="itemKey(item)"
        >
          <slot :item="item" />
        </template>
      </div>
    </template>
  </div>
</template>
