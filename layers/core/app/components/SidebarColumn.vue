<script setup lang="ts">
// The sidebar shows this many boxes on narrow screens before
// "Show more" unfolds the rest.
const MOBILE_VISIBLE_BOXES = 3

const { data: boxes } = await useAsyncData('sidebar', () =>
  queryCollection('sidebar').where('visible', '=', true).order('order', 'ASC').all()
)

const expanded = ref(false)
</script>

<template>
  <aside :aria-label="$t('sidebar.label')">
    <SidebarBox
      v-for="(box, index) in boxes ?? []"
      :key="box.id"
      :box="box"
      :class="{ 'max-md:hidden': index >= MOBILE_VISIBLE_BOXES && !expanded }"
    />

    <button
      v-if="(boxes?.length ?? 0) > MOBILE_VISIBLE_BOXES && !expanded"
      type="button"
      class="w-full bg-surface px-3 py-2 text-sm font-bold text-link shadow-box md:hidden"
      @click="expanded = true"
    >
      {{ $t('sidebar.showMore') }}
    </button>
  </aside>
</template>
