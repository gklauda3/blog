<script setup lang="ts">
import type { SidebarCollectionItem } from '@nuxt/content'

// The sidebar shows this many boxes on narrow screens before
// "Show more" unfolds the rest.
const MOBILE_VISIBLE_BOXES = 3

// Fields the boxes need. The raw text (`rawbody`) is left out on purpose: it
// exists only for the editor.
const PUBLIC_FIELDS = ['id', 'stem', 'kind', 'order', 'visible', 'heading', 'url', 'body'] as const

const { data: boxes } = await useAsyncData('sidebar', async () =>
  await queryCollection('sidebar').where('visible', '=', true).order('order', 'ASC').select(...PUBLIC_FIELDS).all() as SidebarCollectionItem[]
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
