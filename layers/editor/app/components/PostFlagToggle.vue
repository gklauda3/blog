<script setup lang="ts">
import type { PostFlag } from '../composables/usePostStore'

// The star ("featured") and the pin ("pinned") of a post, as a toggle button:
// in the post list, where it saves at once, and in the header of the post
// editor, where it changes the draft.
const props = defineProps<{
  flag: PostFlag
  pressed: boolean
  // Title of the post: the name of the button says which post it switches.
  postTitle: string
  loading?: boolean
  // Why the button cannot be used; it is disabled as long as this is set.
  disabledHint?: string
}>()

const emit = defineEmits<{
  toggle: [value: boolean]
}>()

const { t } = useI18n()

const icon = computed(() => props.flag === 'featured' ? 'i-lucide-star' : 'i-lucide-pin')

// The name is the same in both states; the state itself is `aria-pressed`.
const label = computed(() => props.flag === 'featured'
  ? t('editor.flags.featuredLabel', { title: props.postTitle })
  : t('editor.flags.pinnedLabel', { title: props.postTitle }))

// The tooltip says what a click does now.
const hint = computed(() => {
  if (props.disabledHint) return props.disabledHint
  if (props.flag === 'featured') return props.pressed ? t('editor.flags.unfeature') : t('editor.flags.feature')
  return props.pressed ? t('editor.flags.unpin') : t('editor.flags.pin')
})
</script>

<template>
  <UTooltip :text="hint">
    <!-- The span takes the pointer for the tooltip while the button is disabled. -->
    <span class="inline-flex">
      <!-- Switched on, the button is filled; the state does not depend on the colour alone. -->
      <UButton
        :icon="icon"
        :color="pressed ? 'primary' : 'neutral'"
        :variant="pressed ? 'solid' : 'ghost'"
        size="sm"
        square
        :loading="loading"
        :disabled="Boolean(disabledHint)"
        :aria-pressed="pressed"
        :aria-label="label"
        @click="emit('toggle', !pressed)"
      />
    </span>
  </UTooltip>
</template>
