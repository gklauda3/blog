export interface SidebarKindInfo {
  kind: SidebarBoxKind
  icon: string
  label: string
  // One line on what a box of this kind shows.
  description: string
}

/** Name, icon and description of the kinds of sidebar boxes, in the language of the interface. */
export function useSidebarKinds() {
  const { t } = useI18n()

  const kinds = computed<SidebarKindInfo[]>(() => [
    { kind: 'content', icon: 'i-lucide-text', label: t('editor.sidebar.kinds.content.label'), description: t('editor.sidebar.kinds.content.description') },
    { kind: 'embed', icon: 'i-lucide-circle-play', label: t('editor.sidebar.kinds.embed.label'), description: t('editor.sidebar.kinds.embed.description') },
    { kind: 'channels', icon: 'i-lucide-share-2', label: t('editor.sidebar.kinds.channels.label'), description: t('editor.sidebar.kinds.channels.description') },
    { kind: 'search', icon: 'i-lucide-search', label: t('editor.sidebar.kinds.search.label'), description: t('editor.sidebar.kinds.search.description') },
    { kind: 'recent', icon: 'i-lucide-list', label: t('editor.sidebar.kinds.recent.label'), description: t('editor.sidebar.kinds.recent.description') },
    { kind: 'categories', icon: 'i-lucide-folder', label: t('editor.sidebar.kinds.categories.label'), description: t('editor.sidebar.kinds.categories.description') }
  ])

  function infoOf(kind: SidebarBoxKind): SidebarKindInfo {
    return kinds.value.find(entry => entry.kind === kind) ?? kinds.value[0]!
  }

  return { kinds, infoOf }
}
