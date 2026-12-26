import { defineCollection } from '@nuxt/content'
import { z } from 'zod'

export const SIDEBAR_KINDS = ['content', 'embed', 'channels', 'search', 'recent', 'categories'] as const

/**
 * The collections of a blog site. Every site calls this in its
 * `content.config.ts`; the content itself lives with the site.
 */
export function defineBlogCollections() {
  return {
    posts: defineCollection({
      type: 'page',
      source: 'posts/*.md',
      schema: z.object({
        // Running number, part of the address (/<postId>/<slug>).
        postId: z.number(),
        // ISO date as text (YYYY-MM-DD), in quotation marks in the front matter.
        date: z.string(),
        // Thumbnail, with the text flowing around it.
        image: z.string().optional(),
        // Narrow version of the thumbnail, if one lies next to it; filled while
        // the file is read (modules/media-steps.ts), not written by hand.
        imageThumb: z.string().optional(),
        // Size of the thumbnail in pixels, filled the same way.
        imageWidth: z.number().optional(),
        imageHeight: z.number().optional(),
        categories: z.array(z.string()).default([]),
        tags: z.array(z.string()).default([]),
        // Appears in the slider on the home page.
        featured: z.boolean().default(false),
        featuredImage: z.string().optional(),
        // Stays at the top of the list and has a coloured background.
        pinned: z.boolean().default(false),
        // A draft is in the repository and in the editor, but nowhere on the
        // public site: no page, no list, no search.
        draft: z.boolean().default(false),
        // Text up to the excerpt marker (<!--more-->); Nuxt Content fills the field
        // but stores it only if the schema knows it.
        excerpt: z.object({ type: z.string(), children: z.any() }).optional(),
        // Raw text of the file for the editor. The public pages do not query the
        // field (see usePosts), so it does not end up in their data.
        rawbody: z.string().optional()
      })
    }),

    pages: defineCollection({
      type: 'page',
      source: 'pages/*.md',
      schema: z.object({
        // As for posts: a draft has no address on the public site.
        draft: z.boolean().default(false),
        // Raw text of the file for the editor, as for posts. The public page
        // does not query the field.
        rawbody: z.string().optional()
      })
    }),

    sidebar: defineCollection({
      type: 'page',
      source: 'sidebar/*.md',
      schema: z.object({
        kind: z.enum(SIDEBAR_KINDS).default('content'),
        order: z.number().default(0),
        visible: z.boolean().default(true),
        // Title bar of the box; without it the box has none.
        heading: z.string().optional(),
        // Only for kind: embed.
        url: z.string().optional(),
        // Raw text of the file for the editor; the public sidebar does not query it.
        rawbody: z.string().optional()
      })
    }),

    // Which category belongs to which, and in which order they are shown.
    // A post only names its categories; without the file they all stand
    // next to each other.
    categories: defineCollection({
      type: 'data',
      source: 'categories.yml',
      schema: z.object({
        categories: z.array(z.object({
          name: z.string(),
          parent: z.string().optional()
        })).default([])
      })
    }),

    settings: defineCollection({
      type: 'data',
      source: 'settings.yml',
      schema: z.object({
        title: z.string(),
        // Address under which the site is published (`https://example.org`).
        // With it every page names its canonical address.
        url: z.string().optional(),
        tagline: z.string().optional(),
        headerImage: z.string().optional(),
        // Size of the header image in pixels; filled while the file is read
        // (modules/media-steps.ts), not written by hand.
        headerImageWidth: z.number().optional(),
        headerImageHeight: z.number().optional(),
        // Address of the icon the browser shows in the tab (favicon).
        icon: z.string().optional(),
        postsPerPage: z.number().default(10),
        menu: z.array(z.object({
          label: z.string(),
          to: z.string()
        })).default([]),
        channels: z.array(z.object({
          label: z.string(),
          icon: z.string(),
          to: z.string()
        })).default([]),
        footer: z.string().optional()
      })
    })
  }
}
