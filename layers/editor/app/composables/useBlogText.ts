/**
 * Texts in the language of the blog (the default locale the site configured)
 * instead of the language of the interface, which follows the browser. This is
 * for everything that ends up in the blog or its repository: commit messages
 * and the typography of the post text. The history of the repository and the
 * posts belong to the blog, whoever edits it and in whichever language.
 */
export function useBlogText() {
  const { t, defaultLocale } = useNuxtApp().$i18n
  return (key: string, params: Record<string, unknown> = {}): string => t(key, params, { locale: defaultLocale })
}
