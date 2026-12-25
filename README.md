# Blog

Blog software for statically served blogs, with an editor as a separate instance. Content is Markdown files in a Git repository; the software and the content of a blog live in separate repositories.

## Layout

Four layers, so that several sites can use the same software with their own look and their own content:

| Folder | Purpose |
|---|---|
| `layers/core` | Blog logic and neutral components. Knows no colours, only variables and utility classes. |
| `layers/editor` | The editor under `/admin` with a small server part for signing in. Only part of the admin instance, not of the public site. |
| `themes/default` | One look: colours, fonts, text formatting. Kept plain, and the template for your own themes. |
| `sites/demo` | An example site: picks the theme and brings placeholder content and images. |

A site pulls in the theme, the core and (only for the admin instance) the editor through `extends` in its `nuxt.config.ts`. The theme comes first there: if it contains a component with the same name as one in the core (for example `PostCard.vue`), the theme's component is used.

## Commands

```bash
npm install
npm run dev          # admin instance including the blog for development, port 3200
npm run dev:public   # the public site only
npm run generate     # public site, static, into sites/demo/.output/public
npm run build:admin  # admin instance with server, into sites/demo/.output
npm run typecheck
```

Without an argument the example site is used. Another site under `sites/` is appended: `npm run dev -- myblog`.

## Your own blog

A blog is a repository of its own with this content:

| Path | Content |
|---|---|
| `content/` | posts, pages, sidebar, `settings.yml` |
| `public/` | served files, among them the images of the media library |
| `nuxt.config.ts` | pulls in the theme, the core and (for the admin instance) the editor |
| `content.config.ts`, `tsconfig.json` | as in the example |
| `theme/` | optional: your own theme instead of `themes/default` |

`sites/demo` is the template for this. The layers are referenced with relative paths (`../../layers/core`), so for development and for building a blog always sits as a folder under `sites/` of this software:

- **Development:** clone the repository of the blog into `sites/<name>`. `sites/*` is excluded from version control here; only the example belongs to the software.
- **Building at the host:** the blog brings a small script that fetches this software, copies itself into `sites/` and builds. It therefore always uses the latest state of the software.

The editor of an admin instance writes only to the repository of the blog; it cannot reach the software.

## Language

The interface texts (labels, "Read more", search, date format and so on) come from `@nuxtjs/i18n`.

- A blog has one language. Set it with `i18n: { defaultLocale: 'de' }` in the `nuxt.config.ts` of the site. English is the default; German ships with the software.
- The public pages are built in that language, regardless of the language of the browser. Addresses carry no language prefix.
- The editor follows the language of the browser.
- Each layer keeps its texts in `i18n/locales/<code>.json`. A site or a theme can add a language or override single texts by shipping its own files there.

## Content of a site

Everything that editors change lives under `content/` of the site:

| Path | Content |
|---|---|
| `settings.yml` | title, header image, menu, channels, posts per page |
| `posts/YYYY-MM-DD-slug.md` | posts |
| `pages/slug.md` | static pages, reachable under `/slug` |
| `sidebar/NN-name.md` | boxes of the sidebar |

### Posts

The address of a post is `/<id>/<slug>`; the slug is the file name without the date.

| Field | Meaning |
|---|---|
| `postId` | running number, part of the address |
| `title`, `description` | title and short description |
| `date` | date as `"YYYY-MM-DD"` in quotation marks |
| `image` | thumbnail, with the text flowing around it |
| `categories`, `tags` | categories and tags |
| `featured`, `featuredImage` | the post appears in the slider on the home page |
| `pinned` | the post stays at the top of the list and has a coloured background |

The line `<!--more-->` in the text is the excerpt marker: the home page shows the post up to that point.

Besides posts and static pages the public site has these addresses: `/page/<n>` for the further pages of the post list, `/category/<slug>` and `/tag/<slug>` for the posts of a category or a tag, and `/search?q=<term>` for the search.

### Sidebar

Every box is a file. `order` sets the sequence, `visible: false` hides the box, `heading` gives it a title bar.

| `kind` | Content |
|---|---|
| `content` | free-form box: the Markdown text of the file |
| `embed` | video or recording from `url`, with the text of the file below it. The player loads only after a click. |
| `channels` | icon bar of the channels from `settings.yml` |
| `search` | search field |
| `recent` | the most recent posts |
| `categories` | categories with their post count |

## Editor

`/admin` lists the posts, `/admin/post/<file name>` opens one (for example `2026-08-19-my-post`), `/admin/post/new` starts a new one.

- **On the left** are the details of the post and the text, either visually or as Markdown source. Both views share the same text.
- **On the right** is the preview: an iframe on `/admin/preview` that receives the current state as a message and shows it in the layout of the site, as a post page or as an entry of the list. The iframe always has the chosen width (phone 375, tablet 768, desktop 1100 pixels) and is scaled down as a whole when space is short. Only this way do the breakpoints of the theme apply as on the real device.
- The border between the columns can be dragged (minimum width 420 pixels per column); the browser remembers the split. Below a window width of 1024 pixels there is only one column with a switch.
- The scissors in the toolbar set the excerpt marker. In the file this is `<!--more-->`.

### Two instances

One site produces two separate deployments:

| | Public site | Admin instance |
|---|---|---|
| Command | `npm run generate` | `npm run build:admin` (sets `BLOG_ADMIN=1`) |
| Kind | static files | Nuxt with a server (as a function at the host) |
| Contains | blog | editor, media library, sign-in; plus the blog for viewing |
| Address | the domain of the blog | a separate address that is linked nowhere |

The public site contains no editor code, no `/admin` and no reference to the admin instance. Separating them by address is intentional: a script that someone managed to inject into a blog page cannot reach the session of the admin instance. The admin instance sends `X-Robots-Tag: noindex, nofollow` with every response.

At the host these are two sites from the same repository with different build commands. Saving in the editor is a commit; the host then rebuilds the public site.

### Sign-in and saving through GitHub

Sign-in runs through a GitHub App (`nuxt-auth-utils`); the sign-in page is `/admin/login`. The server exchanges the code for the token and puts it into an encrypted session cookie that scripts in the browser cannot read. The editor does not talk to GitHub itself but to the proxy `/api/github` of its own server, which attaches the token.

- **Who gets in:** whoever can write to the configured repository; the server checks this at sign-in. `NUXT_EDITOR_ALLOWED_USERS` additionally restricts access to individual GitHub accounts.
- **The proxy** allows only the configured repository, `/user` and `/graphql`. It accepts writing requests only from its own address.
- **Token expiry:** tokens of a GitHub App are valid for eight hours; the server renews them on its own. If that fails, the session ends and the editor asks for a new sign-in.
- **Reading:** with a repository configured, the editor reads the list and the posts from GitHub, not from the build. The build lags one deploy behind every save.
- **Writing:** the front matter of the file is preserved as far as it has not changed, including fields the editor does not know (`shared/utils/postFile.ts`). If the date or the slug changes, the file name changes: the new file is created, then the old one is removed (two commits).
- **Conflict:** if the file was changed elsewhere since it was loaded, GitHub rejects the save. The editor reports this and overwrites nothing.
- Ctrl+S saves. Unsaved changes are marked in the header, and the editor asks before you leave them.


| Environment variable | Meaning |
|---|---|
| `BLOG_ADMIN` | `1` builds the admin instance. Without it the public site is built. |
| `NUXT_PUBLIC_EDITOR_REPOSITORY` | `owner/name`. Empty: the editor shows the posts from the build and does not save (view only, without sign-in). |
| `NUXT_PUBLIC_EDITOR_BRANCH` | Branch that is saved to. Default `main`. |
| `NUXT_PUBLIC_EDITOR_CONTENT_PATH` | Content folder in the repository of the blog. Default `content`. |
| `NUXT_PUBLIC_EDITOR_PUBLIC_PATH` | Folder of the served files in the repository of the blog. Default `public`. The media library stores images below it. |
| `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID of the GitHub App. |
| `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | Client secret of the GitHub App. |
| `NUXT_APP_SECRET` | Secret for the session cookie, at least 32 characters (`openssl rand -base64 32`). In development Nuxt generates it itself, a build does not. |
| `NUXT_EDITOR_ALLOWED_USERS` | Optional: allowed GitHub accounts, separated by commas. |

The defaults are in `layers/editor/nuxt.config.ts`; a site overrides paths in its own `nuxt.config.ts`. Locally the variables belong in the `.env` of the site, for example `sites/demo/.env` (not in the repository).

**Creating the GitHub App** (once, in the account that owns the repository of the blog):

1. "Settings" → "Developer settings" → "GitHub Apps" → "New GitHub App".
2. "Callback URL": `https://<address of the admin instance>/auth/github`, for development additionally `http://localhost:3200/auth/github`.
3. Switch off "Webhook".
4. "Repository permissions" → "Contents": "Read and write". Nothing else.
5. Create the app, note the client ID, generate a client secret.
6. "Install App": install it only for the repository of the blog.

So far the flow has only been tested against a local mock of the GitHub API, not against GitHub itself.

Not built yet: drafts (every save publishes), deleting posts.

Taken over from the wiki project are the list rule (`tiptap-extensions/orderedList.ts`: only digits open a numbered list, otherwise an abbreviation such as "e.g." at the start of a paragraph would become a list) and the link dialog.

### Media library

`/admin/media` shows all images of the site, that is everything under `publicPath`, as a masonry grid: most recent months first, with search and a month filter. There are no albums. The same library opens as a picker dialog from the image button of the editor and next to the fields for the thumbnail and the slider image.

- **Uploading:** through the button or by dropping files. Every image is a commit and ends up under `uploads/<year>/<month>/`; the file name is derived from the original (lower case, hyphens), with `-2` on a clash.
- **Always AVIF:** JPEG, PNG and WebP are scaled down in the browser to an edge length of at most 1600 px and converted to AVIF (`app/utils/imagePrepare.ts`, encoder `@jsquash/avif` as WebAssembly, loaded only on the first upload). SVG, GIF and AVIF stay as they are. After conversion a limit of 2 MB applies.
- **Visible at once:** the site serves a new image only after the next build. Until then the media library, the editor and the preview fetch it from the repository (`useMediaFallback`, `tiptap-extensions/mediaImage.ts`).
- **Deleting:** before that, the usage check shows in which Markdown and YAML files of the content folder the address of the image appears.
- Without a configured repository the media library shows only a notice.

The grid (`components/MasonryGrid.vue`) puts every entry into the column that is currently the shortest. GitHub's file tree does not know the aspect ratios; the media library reads them from the loaded images and then redistributes.

## Creating a theme

A theme provides in its CSS file what the core expects:

- Colours: `page`, `canvas`, `surface`, `surface-pinned`, `frame`, `line`, `ink`, `muted`, `link`, `bar`, `bar-ink`
- Fonts: `font-body`, `font-heading`
- Sizes: `text-title`, `text-body`, `text-meta`, `max-w-frame`, `w-thumb`
- Shadows: `shadow-frame`, `shadow-box`
- Utility classes for backgrounds (may be empty): `bg-pattern-page`, `bg-pattern-canvas`, `bg-bar-gradient`
- Text formatting under `.prose-body` and `.prose-compact`

`themes/default/app/assets/css/main.css` is the template for this. A theme is a Nuxt layer of its own; it can live in this software under `themes/` or in the repository of a blog.

## License

MIT, see `LICENSE`.
