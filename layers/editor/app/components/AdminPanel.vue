<script setup lang="ts">
// One screen of the administration next to the menu: a header with the title
// (the only h1 of the screen) and the actions, below it the content.
defineProps<{
  title: string
  // The content fills the panel itself (media library, editor columns)
  // instead of scrolling in a padded body.
  flush?: boolean
}>()
</script>

<template>
  <UDashboardPanel
    role="main"
    :ui="flush ? { body: 'gap-0 overflow-hidden p-0 sm:gap-0 sm:p-0' } : undefined"
  >
    <template #header>
      <UDashboardNavbar :ui="{ title: 'min-w-0', right: 'min-w-0' }">
        <template #leading>
          <UDashboardSidebarCollapse />
        </template>
        <template #title>
          <span class="truncate">{{ title }}</span>
          <slot name="title-trailing" />
        </template>
        <template #right>
          <slot name="actions" />
        </template>
      </UDashboardNavbar>
      <slot name="toolbar" />
    </template>

    <template #body>
      <slot />
    </template>
  </UDashboardPanel>
</template>
