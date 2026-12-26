<script setup lang="ts">
import { shareSite } from '#build/share-images.mjs'

const { t } = useI18n()
const route = useRoute()
const settings = await useBlogSettings()

// Every public page names its own address, without query and with the
// closing slash, as soon as the settings say where the site is published.
const canonical = computed(() => canonicalUrl(settings.value.url, route.path))
useHead({
  link: () => canonical.value ? [{ rel: 'canonical', key: 'canonical', href: canonical.value }] : []
})
// What a messenger or a social network shows for a shared link. A post
// replaces title, description and picture with its own.
useSeoMeta({
  ogUrl: () => canonical.value,
  ogSiteName: () => settings.value.title,
  ogType: 'website',
  ogImage: () => shareSite ? shareImageUrl(settings.value.url, 'site') : undefined,
  twitterCard: 'summary'
})
</script>

<template>
  <div class="min-h-screen bg-page bg-pattern-page font-body text-body text-ink lg:py-8">
    <!-- First stop for the keyboard: past header and menu straight to the text. -->
    <a
      href="#content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-bar focus:px-3 focus:py-2 focus:text-bar-ink"
    >{{ t('nav.skipToContent') }}</a>

    <div class="mx-auto max-w-frame shadow-frame">
      <SiteHeader />
      <SiteNav />

      <div class="grid gap-5 bg-canvas bg-pattern-canvas p-2.5 md:grid-cols-[minmax(0,1fr)_16rem] md:pt-5">
        <main
          id="content"
          tabindex="-1"
          class="min-w-0 outline-none"
        >
          <slot />
        </main>
        <SidebarColumn />
      </div>

      <SiteFooter />
    </div>

    <!-- The search window; the button in the sidebar and the shortcut open it. -->
    <ClientOnly>
      <SiteSearch />
    </ClientOnly>
  </div>
</template>
