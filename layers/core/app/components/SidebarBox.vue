<script setup lang="ts">
import type { SidebarCollectionItem } from '@nuxt/content'

const props = defineProps<{
  box: SidebarCollectionItem
}>()

const settings = await useBlogSettings()

// A box without text of its own (front matter only) has an empty body.
const hasBody = computed(() => (props.box.body?.value?.length ?? 0) > 0)
</script>

<template>
  <section class="mb-5 bg-surface shadow-box">
    <h2
      v-if="box.heading"
      class="bg-bar bg-bar-gradient px-3 py-0.5 text-[0.9375rem] leading-5 text-bar-ink"
    >
      {{ box.heading }}
    </h2>

    <div class="px-3 py-2.5">
      <ChannelLinks
        v-if="box.kind === 'channels'"
        :channels="settings.channels"
      />

      <UContentSearchButton
        v-else-if="box.kind === 'search'"
        :collapsed="false"
        :label="$t('search.placeholder')"
        class="w-full"
      />

      <!-- The boxes that list posts load their own data, so a sidebar
           without them loads nothing about posts. -->
      <SidebarRecentPosts v-else-if="box.kind === 'recent'" />

      <SidebarCategories v-else-if="box.kind === 'categories'" />

      <template v-else>
        <EmbedPlayer
          v-if="box.kind === 'embed' && box.url"
          :url="box.url"
          class="mb-2"
        />
        <div
          v-if="hasBody"
          class="prose-body prose-compact"
        >
          <ContentRenderer
            :value="box"
            :prose="false"
            :components="contentComponents"
          />
        </div>
      </template>
    </div>
  </section>
</template>
