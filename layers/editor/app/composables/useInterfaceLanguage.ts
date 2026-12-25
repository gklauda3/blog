/**
 * Language tag of the current interface language (`en-US`, `de-DE`), for
 * formatting dates and numbers in the editor.
 */
export function useInterfaceLanguage() {
  const { locale, localeProperties } = useNuxtApp().$i18n
  return computed(() => localeProperties.value.language ?? locale.value)
}
