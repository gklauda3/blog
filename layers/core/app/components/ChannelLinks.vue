<script setup lang="ts">
defineProps<{
  channels: { label: string, icon: string, to: string }[]
}>()
</script>

<template>
  <ul class="flex flex-wrap gap-2">
    <li
      v-for="channel in channels"
      :key="channel.to"
    >
      <a
        :href="channel.to"
        :aria-label="channel.label"
        :title="channel.label"
        rel="noopener me"
        class="block text-ink hover:text-link"
      >
        <UIcon
          :name="channel.icon"
          class="block size-7"
        />
      </a>
    </li>
  </ul>
</template>
