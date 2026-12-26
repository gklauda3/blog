<script setup lang="ts">
import type { Locale, Messages } from '@nuxt/ui'
import { localeContextInjectionKey } from '@nuxt/ui/composables'
import { cs, de, en, es, fr, it, nl, pl, pt, sv } from '@nuxt/ui/locale'
import { useLocalStorage } from '@vueuse/core'

// Images that the site does not serve yet come from the repository in the editor.
useMediaFallback()

const route = useRoute()
const { t, locale, localeCodes, setLocale } = useI18n()

// The components of Nuxt UI bring texts of their own ("Close", "Collapse
// sidebar"), mostly as names for screen readers. They follow the language of
// the editor as well. Listed are the languages the core ships; any other
// falls back to English.
const UI_LOCALES: Record<string, Locale<Messages>> = { cs, de, en, es, fr, it, nl, pl, pt, sv }
provide(localeContextInjectionKey, computed(() => UI_LOCALES[locale.value] ?? en))

// The sign-in page stands alone; everything else gets the menu.
const hasMenu = computed(() => route.path.replace(/\/$/, '') !== '/admin/login')

// Whoever is signed in learns when the software has moved on.
const { signedIn } = useEditorSession()
const { check: checkSoftware } = useSoftwareUpdate()
if (import.meta.client) {
  const stop = watch(signedIn, (value) => {
    if (!value) return
    void checkSoftware()
    nextTick(() => stop())
  }, { immediate: true })
}

// The screens for a post or a page need the width for their two columns: the
// menu starts collapsed to icons there, every time one is opened. Everywhere
// else it is as the browser last left it.
const isEditorScreen = computed(() => /^\/admin\/(?:post|page)\//.test(route.path))
const preferredCollapsed = useLocalStorage('blog-admin-menu-collapsed', false)
const editorCollapsed = ref(true)
watch(() => route.path, () => {
  editorCollapsed.value = true
})
const collapsed = computed({
  get: () => isEditorScreen.value ? editorCollapsed.value : preferredCollapsed.value,
  set: (value) => {
    if (isEditorScreen.value) editorCollapsed.value = value
    else preferredCollapsed.value = value
  }
})

// The editor speaks the language of the browser: the first of its languages
// that there are texts for. The blog itself keeps the language the site
// configured (the default locale), so this happens here and not globally:
// only the pages of the editor use this layout. The preview in the iframe is a
// document of its own with the blog's layout and never gets here. Nothing is
// stored; every load of the editor decides anew.
if (import.meta.client) {
  const wanted = matchBrowserLocale(navigator.languages, localeCodes.value)
  if (wanted && wanted !== locale.value) await setLocale(wanted)
}
</script>

<template>
  <!-- The group remembers nothing itself (`persistent`): the collapsed state
       is kept above, because it differs between the kinds of screens. -->
  <UDashboardGroup
    v-if="hasMenu"
    unit="rem"
    :persistent="false"
    class="font-sans text-sm text-default"
  >
    <AdminMenu v-model:collapsed="collapsed" />
    <slot />
    <AdminSearch />
    <!-- The live region for what `useAnnouncer` says: where a moved box or
         row landed, that an entry was added or removed. Toasts announce
         themselves. -->
    <NuxtAnnouncer />
  </UDashboardGroup>

  <main
    v-else
    class="min-h-screen bg-default font-sans text-sm text-default"
    :aria-label="t('editor.login.title')"
  >
    <slot />
  </main>
</template>
