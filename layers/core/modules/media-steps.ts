import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { imageSize } from 'image-size'
import { defineNuxtModule } from 'nuxt/kit'

// Smaller versions of an image may lie next to it in the public folder:
// `photo.480.avif` next to `photo.avif`, or next to an original kept in its
// own format (`map.jpg`). While the Markdown files are read, this module
// looks for them and tells the browser about them, so that a phone does not
// load the image a wide screen needs:
//
// - an image in the text gets `srcset` and `sizes`, and a link to the full
//   image around it unless it already stands inside a link,
// - an image whose full version is an original in another format is shown
//   through its widest step; only the link leads to the original,
// - the thumbnail of a post (`image`) gets its narrowest step as `imageThumb`,
// - every image gets `width` and `height`, also one without steps, the
//   thumbnail and the header image: the page then keeps the room free and
//   does not jump while the images load.
//
// How wide an image is shown depends on the theme: the text column, the
// sidebar and the thumbnail have their widths from its CSS. A theme with
// other widths names them in its `nuxt.config.ts` (`mediaSteps`), so that
// the browser is told the truth and does not load a wider file than needed.
//
// Nothing has to be loaded in the browser for that: the result is part of
// the parsed content. A text that is edited in the browser (the preview of
// the editor) is not parsed here and shows the full images.

export interface MediaStepsOptions {
  // Widths of the steps to look for.
  widths: number[]
  // Widest the text column of the theme gets, as a CSS length.
  column: string
  // Width of the sidebar next to the text, as a CSS length.
  sidebar: string
  // Width of the thumbnail of a post, as a CSS length.
  thumb: string
  // From this viewport width on the column no longer fills the screen.
  breakpoint: string
}

type Node = string | [string, Record<string, unknown>, ...Node[]]

function isElement(node: unknown): node is [string, Record<string, unknown>, ...Node[]] {
  return Array.isArray(node) && typeof node[0] === 'string'
}

export default defineNuxtModule<MediaStepsOptions>({
  meta: { name: 'blog-media-steps', configKey: 'mediaSteps' },
  defaults: {
    widths: [480, 960, 1600],
    column: '46rem',
    sidebar: '16rem',
    thumb: '9rem',
    breakpoint: '48rem'
  },

  setup(options, nuxt) {
    const publicDir = join(nuxt.options.rootDir, 'public')
    const widths = [...options.widths].sort((a, b) => a - b)

    /** `/uploads/2026/08/photo.avif` → the file below the public folder. */
    function fileOf(address: string): string | undefined {
      if (!address.startsWith('/') || address.startsWith('//') || /[?#]/.test(address)) return undefined
      try {
        return join(publicDir, ...decodeURI(address).split('/').filter(Boolean))
      }
      catch {
        return undefined
      }
    }

    const stepAddress = (address: string, width: number) => address.replace(/\.[a-z0-9]+$/i, `.${width}.avif`)

    interface Steps {
      // Address and width of every version, narrowest first.
      versions: Array<{ address: string, width: number }>
      // What the page shows where the browser knows no `srcset`.
      shown: string
      // The full image, for the link around it.
      full: string
      width?: number
      height?: number
    }

    const measured = new Map<string, { width: number, height: number } | undefined>()

    /** Width and height of an image of the site; nothing for a file that is no image. */
    function measure(address: string): { width: number, height: number } | undefined {
      if (measured.has(address)) return measured.get(address)
      let result: { width: number, height: number } | undefined
      const file = fileOf(address)
      if (file && /\.(avif|jpe?g|png|webp|gif|svg)$/i.test(address) && existsSync(file)) {
        try {
          const { width, height } = imageSize(readFileSync(file))
          if (width && height) result = { width, height }
        }
        catch {
          // A file that cannot be measured stays without its size.
        }
      }
      measured.set(address, result)
      return result
    }

    const known = new Map<string, Steps | undefined>()

    function stepsOf(address: string): Steps | undefined {
      if (known.has(address)) return known.get(address)
      let result: Steps | undefined
      const file = fileOf(address)
      if (file && /\.[a-z0-9]+$/i.test(address)) {
        const versions = widths
          .filter((width) => {
            const step = fileOf(stepAddress(address, width))
            return !!step && existsSync(step)
          })
          .map(width => ({ address: stepAddress(address, width), width }))
        // Without the full image there is nothing to link to: such an image stays as it is.
        if (versions.length && existsSync(file)) {
          let width: number | undefined
          let height: number | undefined
          if (/\.avif$/i.test(address)) {
            try {
              ({ width, height } = imageSize(readFileSync(file)))
            }
            catch {
              // A file that cannot be measured is treated like an original.
            }
          }
          if (width && height) {
            // The full image is itself an AVIF: it is the widest version, and
            // a step that is not narrower than it adds nothing.
            const full = width
            result = {
              versions: [...versions.filter(version => version.width < full), { address, width: full }],
              shown: address,
              full: address,
              width,
              height
            }
          }
          else {
            // An original in its own format is for downloading, not for showing.
            result = { versions, shown: versions[versions.length - 1]!.address, full: address }
          }
        }
      }
      known.set(address, result)
      return result
    }

    /** `column` is the width the image has next to the sidebar; below the breakpoint it fills the screen. */
    function sizesFor(steps: Steps, column: string): string {
      const widest = steps.versions[steps.versions.length - 1]!.width
      return `(min-width: ${options.breakpoint}) min(${widest}px, ${column}), min(${widest}px, 100vw)`
    }

    /** Adds the steps to every image below `nodes`; returns whether anything changed. */
    function walk(nodes: Node[], insideLink: boolean, column: string): boolean {
      let changed = false
      for (const [index, node] of nodes.entries()) {
        if (!isElement(node)) continue
        const [tag, props] = node
        if (tag === 'img' && typeof props.src === 'string') {
          const steps = stepsOf(props.src)
          if (!steps) {
            const size = measure(props.src)
            if (size) {
              props.width = size.width
              props.height = size.height
              changed = true
            }
            continue
          }
          props.src = steps.shown
          props.srcset = steps.versions.map(version => `${version.address} ${version.width}w`).join(', ')
          props.sizes = sizesFor(steps, column)
          if (steps.width && steps.height) {
            props.width = steps.width
            props.height = steps.height
          }
          if (!insideLink) {
            // An image without a description gives the link around it no
            // name: the file name stands in for it.
            const name = steps.full.split('/').pop() ?? steps.full
            nodes[index] = ['a', props.alt ? { href: steps.full } : { 'href': steps.full, 'aria-label': name }, node]
          }
          changed = true
          continue
        }
        const children = node.slice(2) as Node[]
        if (walk(children, insideLink || tag === 'a', column)) {
          node.splice(2, node.length - 2, ...children)
          changed = true
        }
      }
      return changed
    }

    function treeOf(value: unknown): Node[] | undefined {
      if (typeof value !== 'object' || value === null) return undefined
      const tree = value as { value?: unknown, children?: unknown }
      if (Array.isArray(tree.value)) return tree.value as Node[]
      if (Array.isArray(tree.children)) return tree.children as Node[]
      return undefined
    }

    // The hook comes from Nuxt Content.
    nuxt.hook('content:file:afterParse' as never, ((context: { content: Record<string, unknown>, collection?: { name?: string } }) => {
      const content = context.content
      const column = context.collection?.name === 'sidebar' ? options.sidebar : options.column
      for (const field of ['body', 'excerpt']) {
        const tree = treeOf(content[field])
        if (tree) walk(tree, false, column)
      }
      if (typeof content.image === 'string') {
        const steps = stepsOf(content.image)
        if (steps) content.imageThumb = steps.versions[0]!.address
        const size = measure(content.image)
        if (size) {
          content.imageWidth = size.width
          content.imageHeight = size.height
        }
      }
      if (typeof content.headerImage === 'string') {
        const size = measure(content.headerImage)
        if (size) {
          content.headerImageWidth = size.width
          content.headerImageHeight = size.height
        }
      }
    }) as never)
  }
})
