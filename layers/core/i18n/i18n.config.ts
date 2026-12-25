// A text missing in one language falls back to English instead of showing
// its key, so a partly translated language stays usable.
export default defineI18nConfig(() => ({
  fallbackLocale: 'en'
}))
