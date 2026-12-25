<script setup lang="ts">
// Images that the site does not serve yet come from the repository in the editor.
useMediaFallback()

// The editor speaks the language of the browser: the first of its languages
// that there are texts for. The blog itself keeps the language the site
// configured (the default locale), so this happens here and not globally:
// only the pages of the editor use this layout. The preview in the iframe is a
// document of its own with the blog's layout and never gets here. Nothing is
// stored; every load of the editor decides anew.
const { locale, localeCodes, setLocale } = useI18n()
if (import.meta.client) {
  const wanted = matchBrowserLocale(navigator.languages, localeCodes.value)
  if (wanted && wanted !== locale.value) await setLocale(wanted)
}
</script>

<template>
  <div class="min-h-screen bg-default font-sans text-sm text-default">
    <slot />
  </div>
</template>
