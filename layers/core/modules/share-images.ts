import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { imageSize } from 'image-size'
import { addTemplate, addTypeTemplate, defineNuxtModule } from 'nuxt/kit'

// A link to a post that is shared in a messenger or a social network is shown
// with a picture. That picture is not fetched by a browser but by the service
// itself, and those read far fewer formats than browsers do: JPEG is the one
// all of them know. The images of the site are AVIF, so this module writes a
// JPEG for sharing next to the built pages:
//
// - `/share/<post number>.jpg` for every post with an image of its own,
// - `/share/site.jpg` from the header image (or the icon) for everything else.
//
// The files exist only in the built site, not in the repository. Which posts
// have one is known before the build and handed to the pages as a list, so
// that no page names a picture that is not there.

export interface ShareImagesOptions {
  // Switched off, nothing is written and no page names a picture.
  enabled: boolean
  // Widest the picture gets; a narrower image keeps its size.
  width: number
  // An image narrower than this is a thumbnail and no use as a picture.
  minWidth: number
  // JPEG quality, 1 to 100.
  quality: number
}

interface Source {
  // File below the public folder.
  file: string
  // Name of the picture below `/share/`, without extension.
  name: string
}

const RASTER = /\.(avif|jpe?g|png|webp|gif)$/i

export default defineNuxtModule<ShareImagesOptions>({
  meta: { name: 'blog-share-images', configKey: 'shareImages' },
  defaults: {
    enabled: true,
    width: 1200,
    minWidth: 200,
    quality: 80
  },

  setup(options, nuxt) {
    const publicDir = join(nuxt.options.rootDir, 'public')
    const contentDir = join(nuxt.options.rootDir, 'content')

    /** The file behind an address of the site, if it is an image wide enough. */
    function usable(address: string | undefined): string | undefined {
      if (!address || !address.startsWith('/') || address.startsWith('//') || /[?#]/.test(address) || !RASTER.test(address)) return undefined
      try {
        const file = join(publicDir, ...decodeURI(address).split('/').filter(Boolean))
        if (!existsSync(file)) return undefined
        const { width } = imageSize(readFileSync(file))
        return width && width >= options.minWidth ? file : undefined
      }
      catch {
        return undefined
      }
    }

    /** The value of a field in the head of a Markdown or YAML file. */
    function field(text: string, name: string): string | undefined {
      const match = new RegExp(`^${name}:[ \\t]*(.*)$`, 'm').exec(text)
      const value = match?.[1]?.trim().replace(/^(["'])(.*)\1$/, '$2')
      return value || undefined
    }

    const sources: Source[] = []
    const posts: number[] = []
    let site = false

    if (options.enabled) {
      const postsDir = join(contentDir, 'posts')
      for (const name of existsSync(postsDir) ? readdirSync(postsDir) : []) {
        if (!name.endsWith('.md')) continue
        const head = readFileSync(join(postsDir, name), 'utf8').split(/^---[ \t]*$/m)[1] ?? ''
        const postId = Number(field(head, 'postId'))
        const file = usable(field(head, 'image'))
        if (!Number.isInteger(postId) || postId <= 0 || !file || field(head, 'draft') === 'true') continue
        sources.push({ file, name: String(postId) })
        posts.push(postId)
      }

      const settingsFile = join(contentDir, 'settings.yml')
      const settings = existsSync(settingsFile) ? readFileSync(settingsFile, 'utf8') : ''
      const file = usable(field(settings, 'headerImage')) ?? usable(field(settings, 'icon'))
      if (file) {
        sources.push({ file, name: 'site' })
        site = true
      }
    }

    addTemplate({
      filename: 'share-images.mjs',
      getContents: () => `export const sharePosts = new Set(${JSON.stringify(posts)})\nexport const shareSite = ${JSON.stringify(site)}\n`
    })
    addTypeTemplate({
      filename: 'types/share-images.d.ts',
      getContents: () => `declare module '#build/share-images.mjs' {\n  export const sharePosts: Set<number>\n  export const shareSite: boolean\n}\n`
    })

    // The development server writes no pictures: nothing fetches them there.
    if (nuxt.options.dev || !sources.length) return

    nuxt.hook('nitro:build:public-assets', async (nitro) => {
      const { default: sharp } = await import('sharp')
      const target = join(nitro.options.output.publicDir, 'share')
      mkdirSync(target, { recursive: true })

      let failed = 0
      const queue = [...sources]
      await Promise.all(Array.from({ length: 8 }, async () => {
        for (let source = queue.pop(); source; source = queue.pop()) {
          try {
            await sharp(source.file)
              .resize({ width: options.width, withoutEnlargement: true })
              // JPEG has no transparency: what shows through becomes white.
              .flatten({ background: '#ffffff' })
              .jpeg({ quality: options.quality, mozjpeg: true })
              .toFile(join(target, `${source.name}.jpg`))
          }
          catch {
            failed++
          }
        }
      }))
      console.info(`[share-images] ${sources.length - failed} pictures for sharing written${failed ? `, ${failed} failed` : ''}`)
    })
  }
})
