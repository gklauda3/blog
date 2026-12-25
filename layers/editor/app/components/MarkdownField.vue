<script setup lang="ts">
// The text of a post, a page or a sidebar box: visually or as Markdown
// source. The two views share the same text.
const model = defineModel<string>({ required: true })

defineProps<{
  // Posts have an excerpt marker (the scissors); pages and boxes do not.
  excerptMarker?: boolean
}>()

const { t } = useI18n()

const mode = ref<'visual' | 'source'>('visual')
</script>

<template>
  <div
    role="group"
    :aria-label="t('editor.post.text.label')"
  >
    <div class="flex items-center gap-2 border-b border-default px-4 py-2">
      <span
        class="text-muted"
        aria-hidden="true"
      >{{ t('editor.post.text.label') }}</span>
      <UFieldGroup size="xs">
        <UButton
          color="neutral"
          :variant="mode === 'visual' ? 'solid' : 'outline'"
          icon="i-lucide-pilcrow"
          :aria-pressed="mode === 'visual'"
          @click="mode = 'visual'"
        >
          {{ t('editor.post.text.visual') }}
        </UButton>
        <UButton
          color="neutral"
          :variant="mode === 'source' ? 'solid' : 'outline'"
          icon="i-lucide-code"
          :aria-pressed="mode === 'source'"
          @click="mode = 'source'"
        >
          {{ t('editor.post.text.source') }}
        </UButton>
      </UFieldGroup>
    </div>

    <!-- On switching, the visual editor is rebuilt and reads the text in afresh. -->
    <BlogEditor
      v-if="mode === 'visual'"
      v-model="model"
      :excerpt-marker="excerptMarker"
    />
    <UTextarea
      v-else
      v-model="model"
      autoresize
      :rows="20"
      variant="none"
      spellcheck="false"
      :aria-label="t('editor.post.text.sourceLabel')"
      class="w-full"
      :ui="{ base: 'px-4 py-3 font-mono text-[13px] leading-relaxed' }"
    />
  </div>
</template>
