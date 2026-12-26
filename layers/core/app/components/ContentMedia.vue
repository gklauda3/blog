<script setup lang="ts">
// What `![description](address)` in a text becomes. Usually an image; an
// address that ends in an audio format becomes a player instead, with the
// description as its name. Markdown has no notation of its own for audio, and
// this one stays valid Markdown in every editor.
//
// `srcset`, `sizes`, `width` and `height` of an image come from
// `modules/media-steps.ts` and fall through to the element.
const props = defineProps<{
  src?: string
  alt?: string
}>()

const { t } = useI18n()

// Images load when they come near the screen, except the first one of the
// first post: see PostCard.
const leadImage = inject(LEAD_IMAGE, undefined)
const isLead = !!leadImage && !leadImage.claimed && !isAudioAddress(props.src ?? '')
if (isLead && leadImage) leadImage.claimed = true

const isAudio = computed(() => isAudioAddress(props.src ?? ''))
const fileName = computed(() => {
  const name = (props.src ?? '').split(/[?#]/)[0]?.split('/').pop() ?? ''
  try {
    return decodeURIComponent(name)
  } catch {
    // Not a valid escape (`100%.mp3`): the name as written.
    return name
  }
})
</script>

<template>
  <span
    v-if="isAudio"
    class="my-3 block"
  >
    <span
      v-if="alt"
      class="mb-1 block font-bold"
    >{{ alt }}</span>
    <!-- The browser's own player: start, pause, position and volume work with the keyboard. -->
    <audio
      controls
      preload="none"
      :src="src"
      :aria-label="alt || fileName"
      class="block w-full"
    />
    <a
      :href="src"
      download
      class="mt-1 inline-block text-meta"
    >{{ t('media.download', { name: fileName }) }}</a>
  </span>
  <img
    v-else
    :src="src"
    :alt="alt ?? ''"
    :loading="isLead ? 'eager' : 'lazy'"
    :fetchpriority="isLead ? 'high' : undefined"
  >
</template>
