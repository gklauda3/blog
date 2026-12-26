/** Site settings from `content/settings.yml` (title, menu, channels, header image). */
export async function useBlogSettings() {
  const { data } = await useAsyncData('blog-settings', () => queryCollection('settings').first())

  return computed(() => ({
    title: data.value?.title ?? 'Blog',
    url: data.value?.url,
    tagline: data.value?.tagline,
    headerImage: data.value?.headerImage,
    headerImageWidth: data.value?.headerImageWidth,
    headerImageHeight: data.value?.headerImageHeight,
    icon: data.value?.icon,
    postsPerPage: data.value?.postsPerPage ?? 10,
    menu: data.value?.menu ?? [],
    channels: data.value?.channels ?? [],
    footer: data.value?.footer
  }))
}
