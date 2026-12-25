/**
 * Language tag of the active locale (`en-US`, `de-DE`) for date and number
 * formatting. Falls back to the locale code when a locale declares no tag.
 */
export function useBlogLanguage() {
  const { locale, localeProperties } = useI18n()

  return computed(() => localeProperties.value.language ?? locale.value)
}
