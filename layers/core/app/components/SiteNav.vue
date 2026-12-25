<script setup lang="ts">
const settings = await useBlogSettings()
const route = useRoute()

const open = ref(false)
watch(() => route.fullPath, () => {
  open.value = false
})
</script>

<template>
  <nav
    class="bg-bar bg-pattern-bar text-bar-ink"
    :aria-label="$t('nav.label')"
  >
    <button
      type="button"
      class="flex w-full items-center gap-2 px-4 py-3 font-bold uppercase md:hidden"
      :aria-expanded="open"
      aria-controls="site-menu"
      @click="open = !open"
    >
      <UIcon
        :name="open ? 'i-lucide-x' : 'i-lucide-menu'"
        class="size-5"
      />
      {{ $t('nav.menu') }}
    </button>

    <ul
      id="site-menu"
      class="px-2.5 md:flex"
      :class="open ? 'block pb-2' : 'hidden'"
    >
      <li
        v-for="item in settings.menu"
        :key="item.to"
      >
        <NuxtLink
          :to="sitePath(item.to)"
          class="block px-2.5 py-2.5 text-[0.9375rem] leading-4 font-bold uppercase hover:bg-white/10"
          exact-active-class="bg-white/15"
        >
          {{ item.label }}
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
