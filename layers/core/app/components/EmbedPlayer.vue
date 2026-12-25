<script setup lang="ts">
const props = defineProps<{
  url: string
}>()

// The player of a third-party provider loads only after a click: until then
// no request goes to it, and the page stays light.
const loaded = ref(false)
const embed = computed(() => resolveEmbed(props.url))
</script>

<template>
  <div
    class="relative bg-bar text-bar-ink"
    :style="{ aspectRatio: embed.aspect }"
  >
    <iframe
      v-if="loaded && embed.src"
      :src="embed.src"
      :title="$t('embed.playerTitle', { provider: embed.provider })"
      class="absolute inset-0 size-full"
      allow="autoplay; encrypted-media; picture-in-picture"
      allowfullscreen
    />

    <button
      v-else-if="embed.src"
      type="button"
      class="absolute inset-0 flex size-full flex-col items-center justify-center gap-1 p-2 text-center hover:bg-white/10"
      @click="loaded = true"
    >
      <UIcon
        name="i-lucide-circle-play"
        class="size-9"
      />
      <span class="text-sm font-bold">{{ $t('embed.load', { provider: embed.provider }) }}</span>
      <span class="text-meta opacity-70">{{ $t('embed.privacyNote', { provider: embed.provider }) }}</span>
    </button>

    <a
      v-else
      :href="url"
      rel="noopener"
      class="absolute inset-0 flex items-center justify-center p-2 text-center text-sm font-bold hover:bg-white/10"
    >
      {{ $t('embed.openAt', { provider: embed.provider }) }}
    </a>
  </div>
</template>
