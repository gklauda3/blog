<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

// The side menu of the administration: the areas, below them the way to the
// blog and the account. Collapses to icons; on narrow screens it is a
// slide-over that the button in the header of every screen opens.
const collapsed = defineModel<boolean>('collapsed', { required: true })

const route = useRoute()
const { t } = useI18n()

// Posts and pages each have a list and an editor screen under different paths.
function isActive(...prefixes: string[]): boolean {
  const path = route.path.replace(/\/$/, '')
  return prefixes.some(prefix => path === prefix || path.startsWith(`${prefix}/`))
}

// Collapsed, the menu hides the labels: the name for screen readers then
// comes from `aria-label`, the one for the eye from the tooltip.
function entry(label: string, icon: string, to: string, active: boolean): NavigationMenuItem {
  return { label, icon, to, active, 'aria-label': label }
}

const areas = computed<NavigationMenuItem[]>(() => [
  entry(t('editor.common.posts'), 'i-lucide-file-text', '/admin', route.path.replace(/\/$/, '') === '/admin' || isActive('/admin/post')),
  entry(t('editor.common.categories'), 'i-lucide-folder-tree', '/admin/categories', isActive('/admin/categories')),
  entry(t('editor.common.mediaLibrary'), 'i-lucide-images', '/admin/media', isActive('/admin/media')),
  entry(t('editor.common.pages'), 'i-lucide-files', '/admin/pages', isActive('/admin/pages', '/admin/page')),
  entry(t('editor.common.sidebar'), 'i-lucide-panel-right', '/admin/sidebar', isActive('/admin/sidebar')),
  entry(t('editor.common.settings'), 'i-lucide-settings', '/admin/settings', isActive('/admin/settings'))
])

const links = computed<NavigationMenuItem[]>(() => [{
  'label': t('editor.menu.viewBlog'),
  'icon': 'i-lucide-external-link',
  'to': '/',
  'target': '_blank',
  'aria-label': t('editor.menu.viewBlogNewTab')
}])
</script>

<template>
  <UDashboardSidebar
    v-model:collapsed="collapsed"
    collapsible
    :default-size="14"
    :collapsed-size="4"
    :menu="{ title: t('editor.menu.label'), description: t('editor.menu.description') }"
    :ui="{ footer: 'flex-col items-stretch border-t border-default' }"
  >
    <template #header="{ collapsed: narrow }">
      <UIcon
        name="i-lucide-pen-line"
        class="size-5 shrink-0 text-primary"
        :class="{ 'mx-auto': narrow }"
      />
      <span
        v-if="!narrow"
        class="truncate font-semibold text-highlighted"
      >{{ t('editor.menu.title') }}</span>
    </template>

    <template #default="{ collapsed: narrow }">
      <UNavigationMenu
        :items="areas"
        :collapsed="narrow"
        orientation="vertical"
        tooltip
        :aria-label="t('editor.menu.label')"
      />
    </template>

    <template #footer="{ collapsed: narrow }">
      <UNavigationMenu
        :items="links"
        :collapsed="narrow"
        orientation="vertical"
        tooltip
        :external-icon="false"
        :aria-label="t('editor.menu.linksLabel')"
      />
      <EditorAccount :collapsed="narrow" />
    </template>
  </UDashboardSidebar>
</template>
