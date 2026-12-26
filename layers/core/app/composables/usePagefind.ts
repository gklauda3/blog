import type { MaybeRefOrGetter } from 'vue'

/** One hit of the search, ready for the search window. */
export interface SearchHit {
  /** Address of the page on the public site, as a path. */
  url: string
  title: string
  /** The passage around the word, as plain text. */
  excerpt: string
  kind: 'post' | 'page'
  /** File name of a post (`posts/<date>-<slug>`), as the index carries it. */
  stem?: string
}

interface PagefindResult {
  data: () => Promise<{ url: string, excerpt: string, meta: Record<string, string | undefined> }>
}

interface PagefindModule {
  options: (options: Record<string, unknown>) => Promise<void>
  init: () => Promise<void>
  debouncedSearch: (term: string, options?: Record<string, unknown>, delay?: number) => Promise<{ results: PagefindResult[] } | null>
}

const RESULT_LIMIT = 12

// The excerpt comes as HTML: escaped text with the hit in `<mark>`. The
// search window shows text.
function plainText(html: string): string {
  return html
    .replace(/<\/?mark>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '\'')
    .replace(/&amp;/g, '&')
}

/**
 * Full-text search over the pages of the built site (Pagefind, see
 * modules/prerender.ts). The index lies under `<base>/pagefind/`; `base` is
 * empty for the site itself and the address of the public site for the
 * administration, which searches the index of that site.
 *
 * Nothing is loaded before the first search. `unavailable` says that there is
 * no index to load: the development server and the administration have none
 * of their own.
 */
export function usePagefind(base: MaybeRefOrGetter<string | undefined> = '') {
  const unavailable = ref(false)
  let loading: Promise<PagefindModule | undefined> | undefined

  function load(): Promise<PagefindModule | undefined> {
    loading ??= (async () => {
      const address = toValue(base)
      if (address === undefined) {
        unavailable.value = true
        return undefined
      }
      try {
        const pagefind = await import(/* @vite-ignore */ `${address.replace(/\/+$/, '')}/pagefind/pagefind.js`) as PagefindModule
        await pagefind.options({ excerptLength: 24 })
        await pagefind.init()
        return pagefind
      } catch {
        unavailable.value = true
        return undefined
      }
    })()
    return loading
  }

  /** The best hits for the term; `null` if a newer search has overtaken this one. */
  async function search(term: string): Promise<SearchHit[] | null> {
    const pagefind = await load()
    if (!pagefind) return []
    const found = await pagefind.debouncedSearch(term, {}, 200)
    if (!found) return null
    const pages = await Promise.all(found.results.slice(0, RESULT_LIMIT).map(result => result.data()))
    return pages.map(page => ({
      // An index of another address names its pages with that address.
      url: new URL(page.url, 'http://localhost').pathname,
      title: page.meta.title ?? page.url,
      excerpt: plainText(page.excerpt),
      kind: page.meta.kind === 'page' ? 'page' : 'post',
      stem: page.meta.stem
    }))
  }

  /** Whether there is an index to search; loads it to find out. */
  const ready = async () => !!(await load())

  return { search, ready, unavailable }
}
