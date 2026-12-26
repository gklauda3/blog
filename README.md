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

node scripts/site.mjs new myblog                      # start a blog of your own under sites/myblog
node scripts/site.mjs import myblog export.xml --uploads <folder>   # take over a WordPress blog
```

Without an argument the example site is used. Another site under `sites/` is appended: `npm run dev -- myblog`.

**Setting up a blog from scratch**, from the GitHub account to the running site and administration, is described step by step in [docs/setup.md](docs/setup.md). The guide exists in all ten languages of the interface ([Deutsch](docs/setup.de.md) · [Français](docs/setup.fr.md) · [Italiano](docs/setup.it.md) · [Español](docs/setup.es.md) · [Nederlands](docs/setup.nl.md) · [Polski](docs/setup.pl.md) · [Português](docs/setup.pt.md) · [Svenska](docs/setup.sv.md) · [Čeština](docs/setup.cs.md)).

## Your own blog

A blog is a repository of its own with this content:

| Path | Content |
|---|---|
| `content/` | posts, pages, sidebar, `settings.yml` |
| `public/` | served files, among them the images of the media library |
| `nuxt.config.ts` | pulls in the theme, the core and (for the admin instance) the editor |
| `content.config.ts`, `tsconfig.json` | as in the example |
| `theme/` | optional: your own theme instead of `themes/default` |

`node scripts/site.mjs new <name>` creates such a blog under `sites/<name>`: the files from `template/` (configuration, the build script `build.mjs`, `ignore-build.mjs` and `vercel.json` for the host) plus the content and images of the example `sites/demo`. The layers are referenced with relative paths (`../../layers/core`), so for development and for building a blog always sits as a folder under `sites/` of this software:

- **Development:** clone the repository of the blog into `sites/<name>`. `sites/*` is excluded from version control here; only the example belongs to the software.
- **Building at the host:** the blog brings a small script that fetches this software, copies itself into `sites/` and builds. It therefore always uses the latest state of the software.

The editor of an admin instance writes only to the repository of the blog; it cannot reach the software.

### Importing from WordPress

`node scripts/site.mjs import <site> <export.xml> [--uploads <folder>] [--keep-originals] [--dry-run]` (`scripts/import-wordpress.mjs`) reads the export file of WordPress ("Tools" → "Export", WXR) and a copy of `wp-content/uploads`.

- **Texts:** posts and pages become Markdown files with their front matter. A post keeps its number, so its address is `/<number>/<slug>/`. Drafts, private and scheduled entries become drafts, sticky posts pinned ones. Links into the old blog (posts, pages, categories, tags) are rewritten; the old addresses are taken from the export, so the permalink scheme does not matter.
- **Categories:** their tree is added to `categories.yml`; what the file holds stays.
- **Media library:** every file goes to `public/uploads/<year>/<month>/` under a name fit for addresses. JPEG, PNG and WebP are converted to AVIF with the narrower versions (`sharp`; the same widths and quality as the upload in the administration, which converts in the browser). `--keep-originals` leaves the files in their format and only adds the narrower versions. The scaled copies WordPress made are not taken over: a reference to one leads to its original, and where the original is gone the widest copy stands in. Without `--uploads` the texts keep the addresses of the old blog for their images.
- **Again and again:** nothing that exists is overwritten, so an interrupted run is simply started again. `--dry-run` writes nothing.
- **Report:** `sites/<site>/.data/import-report.txt` lists missing files, images that could not be converted, texts with leftover shortcodes and what was skipped.
- **Not taken over:** comments, users, menus, widgets, theme settings. Shortcodes of plugins stay in the text, except `[caption]` and `[gallery]`; embedded players become a link.

Tested with a small export made for the purpose, not yet with the export of a large real blog.

## Language

The interface texts (labels, "Read more", search, date format and so on) come from `@nuxtjs/i18n`.

- A blog has one language. Set it with `i18n: { defaultLocale: 'de' }` in the `nuxt.config.ts` of the site. English is the default.
- Shipped languages: English (`en`), German (`de`), French (`fr`), Italian (`it`), Spanish (`es`), Dutch (`nl`), Polish (`pl`), Portuguese (`pt`), Swedish (`sv`) and Czech (`cs`). English and German are maintained by the author. The others are machine translations that no native speaker has reviewed yet; corrections are welcome. A text missing in a language falls back to English.
- The public pages are built in that language, regardless of the language of the browser. Addresses carry no language prefix.
- The app fetches the texts when it starts, from an address that changes whenever a text changes. A page opened before such a build went online would not find them any more and show keys (`embed.load`) instead of labels. `app/plugins/locale-guard.client.ts` therefore reloads the page once when the texts are missing; if they still are, a page that came complete from the server is left as it is, with its texts and plain links, and the app does not start.
- The editor follows the language of the browser.
- Each layer keeps its texts in `i18n/locales/<code>.json`. A site or a theme can add a language or override single texts by shipping its own files there.

## Content of a site

Everything that editors change lives under `content/` of the site:

| Path | Content |
|---|---|
| `settings.yml` | title, header image, icon, menu, channels, posts per page |
| `posts/YYYY-MM-DD-slug.md` | posts |
| `pages/slug.md` | static pages, reachable under `/slug` |
| `sidebar/NN-name.md` | boxes of the sidebar |
| `categories.yml` | which category belongs to which, and their order |

### Posts

The address of a post is `/<id>/<slug>/`; the slug is the file name without the date.

| Field | Meaning |
|---|---|
| `postId` | running number, part of the address |
| `title`, `description` | title and short description |
| `date` | date as `"YYYY-MM-DD"` in quotation marks |
| `image` | thumbnail, with the text flowing around it |
| `categories`, `tags` | categories and tags |
| `featured`, `featuredImage` | the post appears in the slider on the home page |
| `pinned` | the post stays at the top of the list and has a coloured background |
| `draft` | the post is saved but appears nowhere on the public site: no page, no list, no search. Static pages know the field too |

The line `<!--more-->` in the text is the excerpt marker: the home page shows the post up to that point.

Besides posts and static pages the public site has these addresses: `/page/<n>/` for the further pages of the post list, `/category/<slug>/` and `/tag/<slug>/` for the posts of a category or a tag (further pages under `/category/<slug>/page/<n>/` and `/tag/<slug>/page/<n>/`), and `/search?q=<term>` for the search.

Addresses end in a slash, as in the WordPress scheme: the links the site writes have that form (`shared/utils/postRoute.ts`; a menu target `/about` is linked as `/about/`), and the static build stores a page as `<address>/index.html`. With `url` in the settings (`https://example.org`) every public page names its own address under it as `<link rel="canonical">` and `og:url`, without the query; without `url` there is neither. The host should serve the form with the slash and not redirect it away (on Vercel `"trailingSlash": true` in `vercel.json`).

### Categories

A post only names its categories. `categories.yml` puts them into a tree: a list of names, each with the name of its parent, in the order they are shown (`shared/utils/categoryTree.ts`).

```yaml
categories:
  - name: Events
  - name: Reports
    parent: Events
```

- The page of a category also shows the posts of the categories below it, and the sidebar box lists the tree with these counts; categories without a post are left out there.
- Two names are the same category when their slugs are. A category posts name but the file does not stands at the top; a parent that does not exist is ignored. Without the file all categories stand next to each other.
- Tags have no tree.

The search runs in the browser and covers the whole text of posts and pages. The static build ends with [Pagefind](https://pagefind.app) (`modules/prerender.ts`): it reads the written pages and puts an index under `/pagefind/`, cut into small files, so a search loads only the few that belong to the word, however large the archive grows. Read is what is marked `data-pagefind-body`, the single view of a post and a static page; list pages are not. The box `search` of the sidebar is a button (`UContentSearchButton`) that opens a search window, as does Ctrl+K; nothing of the index is loaded before the first search (`usePagefind`). The development server has no index and the window says so.

The administration searches the same index from its own address. For that the host of the public site has to allow other addresses to read the folder: the header `Access-Control-Allow-Origin: *` on `/pagefind/*` (on Vercel a `headers` entry in `vercel.json`). The index holds nothing that the pages do not show. The page `/search?q=…` still answers such an address and shows title, date and description.

### Sidebar

Every box is a file. `order` sets the sequence, `visible: false` hides the box, `heading` gives it a title bar.

| `kind` | Content |
|---|---|
| `content` | free-form box: the Markdown text of the file |
| `embed` | video or recording from `url`, with the text of the file below it. The player loads only after a click. |
| `channels` | icon bar of the channels from `settings.yml` |
| `search` | button that opens the search window |
| `recent` | the most recent posts |
| `categories` | categories with their post count |

## How the pages load their data

The public site is built statically: starting from the home page, the build follows every link and writes each page as an HTML file plus a `_payload.json` with the data of that page. A visitor who moves on inside the site gets only the `_payload.json` of the next page.

So every page loads only what it shows (`layers/core/app/composables/usePosts.ts`):

| Page | Data |
|---|---|
| `/`, `/page/<n>` | the posts of that page with their excerpt (the whole text only for a post without excerpt marker), and the number of all posts for the pagination |
| home page | additionally the featured posts for the slider: title, description, images |
| `/category/<slug>`, `/tag/<slug>` and their further pages | the same, for the posts of the term |
| `/<id>/<slug>` | that post, and title and address of the previous and the next one |
| `/search` | the search index: title, description, date, address, categories and tags of all posts, without text |
| sidebar, on every page | `recent`: title and address of five posts; `categories`: names and counts |

- **One index, reduced on the server.** While a page is built, its data handlers read a light index of all posts (no text), work out which posts the page shows, fetch only those with their text and return just that. The pure steps (order, paging, terms, neighbours, counting, searching) are plain functions in `layers/core/shared/utils`.
- **Only the search index grows with the number of posts**, and only the search page carries it. Every other page stays the same size however many posts there are; a category or a tag with many posts gets further pages instead of one long one.
- **Build time** grows with the number of pages, not with pages times posts: one page per post, per category, per tag and per ten posts (the setting "posts per page") of the list and of every category and tag. A site with about 1,400 posts, 70 categories and 3,000 tags comes to about 7,000 pages and builds in about nine minutes on a developer machine.
- **Dead links do not stop the build.** The build also follows the links in the text of the posts. One that leads to a page that does not exist (a mistyped address, an external address without `https://`) is skipped and listed at the end of the build; any other error still aborts it (`layers/core/modules/prerender.ts`).
- **Static pages are built even when nothing links to them**: every file under `content/pages` is named to the build.
- **Not built ahead means queried in the browser.** An address the build did not write, that is one that does not exist, is answered by the fallback page of the host (`404.html` or `200.html`). Its data handlers then run in the browser, and Nuxt Content downloads the database of the collection for that (`__nuxt_content/posts/sql_dump.txt`, all posts with their text) before the "not found" message appears. Pages that were built never do this.
- A theme that replaces `PostList`, `PostCard`, `PostPager`, `FeaturedSlider` or `SidebarBox` gets exactly these reduced data as props, not whole posts.

## Editor

The editor is an administration in the manner of the WordPress admin: a side menu on every screen, and one area per kind of content.

| Address | Area |
|---|---|
| `/admin` | Posts: table of all posts, 25 to a page. The names of the files come from the repository in one request and give the order (they begin with the date); the content is read only for the page shown. The search is a window of its own (`AdminSearch.vue`, opened by the button above the table or the keyboard shortcut on every screen): it looks through the whole text and a hit opens the post or page for editing. What is published is searched in the index of the public site (the address `url` of the settings), which every publication rewrites; drafts have no page there and are searched in the text this instance was built with, posts added since by title and categories. Without that index (no address, the host does not allow reading it) the second way covers all posts. |
| `/admin/post/<file name>` | one post (for example `2026-08-19-my-post`); `/admin/post/new` starts a new one |
| `/admin/categories` | the tree of the categories |
| `/admin/media` | media library |
| `/admin/pages` | Pages: table of the static pages |
| `/admin/page/<slug>` | one page; `/admin/page/new` starts a new one |
| `/admin/sidebar` | the boxes of the sidebar |
| `/admin/settings` | form for `settings.yml` |
| `/admin/preview` | the preview that the post and page screens show in an iframe |
| `/admin/login` | sign-in |

- **Menu:** Posts, Media library, Pages, Sidebar, Settings; at the bottom "View blog" (new tab) and the account. It collapses to icons, and the browser remembers that. On the screens for a post or a page it starts collapsed every time, because the two columns need the width. Below a window width of 1024 pixels it is a slide-over that the button in the header opens.
- **Every save is a commit**, and the host rebuilds the public site after it. The editor therefore writes only on an explicit action (Save, a toggle in the post list, a confirmed deletion), never while typing or navigating.
- **View only:** without a configured repository all areas show what is in the build, and every writing action is switched off with a note saying why.

### Posts

`/admin` shows the posts as a table (title, categories, date), newest first; the search window looks through the whole text of the posts.

- **Star and pin:** two toggle buttons per row. The star marks a post as featured (it appears in the slider at the top of the home page), the pin keeps it at the top of the list. A click saves at once as one commit; the row shows the new state immediately and falls back if the save fails.
- **Row actions:** Edit, View (the public address in a new tab), Delete. Deleting asks first and is a commit; there is no trash.

The screen for a post has two columns:

- **On the left** are the details of the post and the text, either visually or as Markdown source. Both views share the same text.
- **On the right** is the preview: an iframe on `/admin/preview` that receives the current state as a message and shows it in the layout of the site, as a post page or as an entry of the list. The iframe always has the chosen width (phone 375, tablet 768, desktop 1100 pixels) and is scaled down as a whole when space is short. Only this way do the breakpoints of the theme apply as on the real device.
- The border between the columns can be dragged (minimum width 420 pixels per column); the browser remembers the split. Below a window width of 1024 pixels there is only one column with a switch.
- **In the header**, next to Save, are the star and the pin again. Here they change the draft and are written with the next Save. The field for the slider image is in the details and only shown while the post is featured; a featured post without one gets a note in the header but can be saved.
- The scissors in the toolbar set the excerpt marker. In the file this is `<!--more-->`.

### Pages

`/admin/pages` lists the static pages (title, address) with Edit, View and Delete. The screen for a page is the one for a post with fewer fields: title, slug, short description and the text, with the preview rendering the page as the public site does (both use the component `PageArticle` of the core).

- The slug is the file name and the address (`/about`). Changing it on an existing page moves the file: the new one is created, then the old one is removed (two commits). Links to the old address are not adjusted.
- A slug cannot be one of the first path segments the site uses itself (`admin`, `search`, `category`, `tag`, `page`, `auth`, `api`; also `new`, which the editor needs for `/admin/page/new`), and not the slug of another page.

### Drafts

The details of a post and of a page have a switch “Draft”. A draft is a file in the repository like any other, with `draft: true`; the lists of the administration mark it. The public site leaves it out where it reads its index of posts, so no list, neighbour link, sidebar box or search knows it, and its address answers with 404.

### Categories

`/admin/categories` shows the categories as a tree with the number of posts. A category moves, with everything below it, by dragging it onto another one (the middle of a row puts it below that category, the upper and lower edge next to it) or with the four buttons of its row: up, down, one level up, below the category above. Every move is announced to screen readers, and the level of a row is also said in words. The tree is written as one commit that changes only `categories.yml`.

A new category is added at the top level. A category leaves the tree only while no post carries it; the ones below it move up. Renaming a category or a tag across all posts is not part of this screen yet.

### Sidebar boxes

`/admin/sidebar` follows the widgets screen of WordPress. On one side are the available kinds of boxes, each with "Add"; on the other the sidebar with its boxes in order, as cards. On narrow screens the two stack, the sidebar first.

- **Adding:** "Add" puts a new box of that kind at the end and opens it. It becomes a file with its first Save, named with the next free number and the heading, or the kind for a box without one (`09-notice.md`, `10-search.md`).
- **Editing:** a card opens in place, one at a time, and shows only the fields of its kind: the heading and "Visible" for all, the address for `embed`, the text for `content` and `embed`. "Save" writes this one file as one commit, "Delete" removes it after a confirmation, "Done" closes the card and keeps what was typed.
- **Order:** drag a card by its handle, or move it with the arrow buttons. The new order is collected and marked as unsaved; "Save order" writes the `order` field of all files whose place changed as one commit (Git data API: blobs, tree, commit, then the branch moves forward). The file names keep their numbers; `order` decides.

### Settings

`/admin/settings` is a form for `content/settings.yml`: title, address of the site, tagline, header image and icon (both from the media library), posts per page, footer, the menu (rows of label and target) and the channels (rows of label, icon and target; the icon field shows the icon for the Iconify name typed). Rows can be added, removed and moved.

The icon is what the browser shows in the tab and in bookmarks (`siteIconLinks` in `shared/utils/media.ts`); it applies to the site and to the editor. A square SVG works best. A PNG is offered as the icon for a home screen too, but has to be uploaded with “Do not convert the full-size image to AVIF” switched on, otherwise it becomes an AVIF, which Safari does not show as an icon.

- Saving writes the file as one commit. Keys the form does not know stay in the file, and so do comments and the layout of everything that has not changed (`shared/utils/settingsFile.ts`).
- The form applies the rules of the `settings` collection (title and every field of a row required, posts per page a number) and on top of them wants a whole number from 1, an icon name of the form `i-<set>-<name>` and, if given, an address of the site of the form `https://example.org` without a path.

### Accessibility

The administration aims at WCAG 2.1 AA. Nuxt UI brings focus handling and ARIA for its components; on top of that every icon button has a name that says what it acts on, the star and the pin expose their state, tables have a caption, form errors are tied to their fields, moves in the sidebar and in the settings rows have buttons besides dragging and are announced (`useAnnouncer` of Nuxt), and after a deletion the focus goes to the neighbouring row. The texts Nuxt UI brings itself follow the language of the editor.

When an image from the media library goes into a text, the editor asks for its description (the alt text); it may stay empty for an image that is pure decoration.

The public pages start with a "Skip to content" link, the slider of featured posts has a pause button and does not move on its own for people who asked their system for less motion, and the colours of the default theme keep a contrast of 4.5:1 for text. A theme of its own is responsible for its own colours.

None of this has been tested with a screen reader yet.

### Two instances

One site produces two separate deployments:

| | Public site | Admin instance |
|---|---|---|
| Command | `npm run generate` | `npm run build:admin` (sets `BLOG_ADMIN=1`) |
| Kind | static files | Nuxt with a server (as a function at the host) |
| Contains | blog | editor, media library, sign-in; plus the blog for viewing |
| Address | the domain of the blog | a separate address that is linked nowhere |

The admin instance writes no pages in advance: it renders a blog page when it is asked for, so its build takes minutes even for a large site. At a host that has its own output format (Vercel), Nuxt writes the admin instance in that format; the public site is plain static files everywhere.

The public site contains no editor code, no `/admin` and no reference to the admin instance. Separating them by address is intentional: a script that someone managed to inject into a blog page cannot reach the session of the admin instance. The admin instance sends `X-Robots-Tag: noindex, nofollow` with every response.

At the host these are two sites from the same repository with different build commands. Saving in the editor is a commit; the host then rebuilds the public site.

### Sign-in and saving through GitHub

Sign-in runs through a GitHub App (`nuxt-auth-utils`); the sign-in page is `/admin/login`. The server exchanges the code for the token and puts it into an encrypted session cookie that scripts in the browser cannot read. The editor does not talk to GitHub itself but to the proxy `/api/github` of its own server, which attaches the token.

- **Who gets in:** whoever can write to the configured repository; the server checks this at sign-in. `NUXT_EDITOR_ALLOWED_USERS` additionally restricts access to individual GitHub accounts.
- **The proxy** allows only the configured repository, `/user` and `/graphql`. It accepts writing requests only from its own address.
- **Token expiry:** tokens of a GitHub App are valid for eight hours; the server renews them on its own. If that fails, the session ends and the editor asks for a new sign-in.
- **Reading:** with a repository configured, the editor reads posts, pages, sidebar boxes and settings from GitHub, not from the build. The build lags one deploy behind every save.
- **Writing:** the front matter of a file is preserved as far as it has not changed, including fields the editor does not know (`shared/utils/contentFile.ts`, used for posts, pages and sidebar boxes). If the date or the slug of a post changes, or the slug of a page, the file name changes: the new file is created, then the old one is removed (two commits).
- **Conflict:** if the file was changed elsewhere since it was loaded, GitHub rejects the save. The editor reports this and overwrites nothing. The same holds for the order of the sidebar boxes: every file is compared with the version that was loaded before the commit is built, and the branch only moves forward.
- Ctrl+S saves on the screens for a post, a page and the settings. Unsaved changes are marked in the header, and the editor asks before you leave them.


| Environment variable | Meaning |
|---|---|
| `BLOG_ADMIN` | `1` builds the admin instance. Without it the public site is built. |
| `NUXT_PUBLIC_EDITOR_REPOSITORY` | `owner/name`. Empty: the editor shows the posts from the build and does not save (view only, without sign-in). |
| `NUXT_PUBLIC_EDITOR_BRANCH` | Branch that is saved to. Default `main`. |
| `NUXT_PUBLIC_EDITOR_CONTENT_PATH` | Content folder in the repository of the blog. Default `content`. |
| `NUXT_PUBLIC_EDITOR_PUBLIC_PATH` | Folder of the served files in the repository of the blog. Default `public`. The media library stores images below it. |
| `NUXT_OAUTH_GITHUB_CLIENT_ID` | Client ID of the GitHub App. |
| `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | Client secret of the GitHub App. |
| `NUXT_SESSION_PASSWORD` | Key of the session cookie, at least 32 random characters. Required outside development, where one is generated. |
| `NUXT_APP_SECRET` | Key the server signs its own data with, at least 32 random characters. Required outside development, where one is generated; without it every request to the admin instance fails. |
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

The areas added with the side menu (post list with its toggles, pages, sidebar boxes, settings) have not been saved against a real repository yet either.

Not built yet: a trash for deleted posts and pages.

**New version of the software:** the host builds the administration from the repository of the blog and does not notice when the software moves on. The administration does (`useSoftwareUpdate`): its build notes the commit of the software it used, and the browser of a signed-in editor asks GitHub for the newest one, at most every half hour and only where the software comes from a public repository at GitHub. If they differ, a notice appears with a button. The button writes the newest commit into `software.json` at the root of the blog, a commit like any other save. The host has to rebuild the administration for that file (it belongs in the list of its "Ignored Build Step", see [docs/setup.md](docs/setup.md)) and must not rebuild the public site for it (`ignore-build.mjs` of the template skips it). The file is only that signal: every build takes the latest state of the software anyway. So far untested against a real host.

Taken over from the wiki project are the list rule (`tiptap-extensions/orderedList.ts`: only digits open a numbered list, otherwise an abbreviation such as "e.g." at the start of a paragraph would become a list) and the link dialog.

### Images and audio in a text

`![description](address)` is rendered by `components/ContentMedia.vue` (`utils/contentComponents.ts` hands it to every `ContentRenderer`, on the site and in the preview of the editor).

- **Audio:** an address that ends in an audio format (`.mp3`, also `.ogg`, `.m4a`, `.wav`) becomes the player of the browser, with the description as its title and a link to download the file. Markdown has no notation of its own for audio; this one stays valid Markdown.
- **Smaller versions:** while the Markdown files are read, `modules/media-steps.ts` looks in `public/` for the narrower versions of every image (see the media library below) and writes them into the page as `srcset` and `sizes`, with `width` and `height` of the full image. The browser then loads the narrowest file that is enough. Nothing is loaded in the browser for this, and no image is computed during the build.
- **Pictures for sharing:** a link shared in a messenger or a social network is shown with a picture, and the services that fetch it read far fewer formats than browsers. `modules/share-images.ts` therefore writes a JPEG of at most 1200 pixels for every post with an image into the built site (`/share/<post number>.jpg`), and one of the header image for everything else (`/share/site.jpg`). The pages name them as `og:image`, together with `og:title`, `og:description` and `og:site_name`. The pictures need the address of the site from the settings: without it, or with the address of another site, no service finds them. They are not part of the repository. `shareImages: { enabled: false }` in the `nuxt.config.ts` of a site switches them off.
- **Full image:** such an image links to its full version, unless it already stands inside a link. If the full version is an original kept in its own format (wider than the largest step), the page shows the largest step and only the link leads to the original.
- **Thumbnail:** the thumbnail of a post uses its narrowest version (`imageThumb`, filled while reading, not written by hand).
- **Layout:** `sizes` tells the browser how wide an image is shown, and that depends on the theme: an image in a text is as wide as the text column, one in a sidebar box as wide as the sidebar. A theme with other widths sets them in its `nuxt.config.ts`: `mediaSteps: { column: '46rem', sidebar: '16rem', thumb: '9rem', breakpoint: '48rem' }`. With wrong values the browser loads wider files than it shows.
- **Size:** every image of the site gets `width` and `height`, also one without narrower versions, the thumbnail and the header image (`headerImageWidth`, `imageWidth` and so on, filled while reading). The page keeps the room free and does not jump while images load.
- **Images in the editor:** an image is an inline node there, as in Markdown, and a lone image stays inside its paragraph (`tiptap-extensions/paragraph.ts`). As a block, which is what the editor's image is out of the box, an image inside a line of text makes the paragraph invalid: the image vanishes at the next keystroke and undo does not bring it back.
- **First image:** the first image of the first post on a page is loaded at once and before the others (`fetchpriority="high"`); all other images load when they come near the screen.
- **Scripts start late:** a page of the static build is complete without its scripts. `server/plugins/late-scripts.ts` takes the script of the app out of the written HTML and starts it when the page has loaded and the browser is idle, or at the first touch, key or click. Until then links work the plain way; a click on the search in that first moment only starts the scripts. Pages rendered on request (development server, administration) are left alone. The plugin rewrites what Nuxt writes into the page (`<script type="module" src>` and the preload of the page data): after a larger update of Nuxt, check that a built page still contains the loader instead of the script tag. The script files are also not announced as preloads (`build:manifest` in `layers/core/nuxt.config.ts`).
- The preview of the editor parses the text in the browser and shows the full images.

### Media library

`/admin/media` shows all images of the site, that is everything under `publicPath`, as a masonry grid: most recent months first, with search and a month filter. There are no albums. The same library opens as a picker dialog from the image button of the editor and next to the fields for the thumbnail and the slider image.

- **Uploading:** through the button or by dropping files. Every image is a commit and ends up under `uploads/<year>/<month>/`; the file name is derived from the original (lower case, hyphens), with `-2` on a clash.
- **AVIF by default:** JPEG, PNG and WebP are converted to AVIF in the browser, at their own size (`app/utils/imagePrepare.ts`, encoder `@jsquash/avif` as WebAssembly, loaded only on the first upload). SVG, GIF and AVIF stay as they are. An image may have up to 10 MB after conversion.
- **Keeping the original:** the upload has an option “Do not convert the full-size image to AVIF”, switched off by default. Switched on, the file itself is stored exactly as it is: for print templates, maps and other files meant to be downloaded in their own format, and for an icon that has to stay a PNG.
- **Smaller versions:** files named `<name>.480.avif`, `<name>.960.avif` or `<name>.1600.avif` are narrower versions of the image next to them (`isMediaStep` in `shared/utils/mediaFile.ts`). The media library does not list them, uses the narrowest as the picture of the tile and deletes them together with their image. The upload creates one for each of these widths the image is wider than, in the same commit as the image, also when the original is kept.
- **Other files:** besides images the media library takes PDF, MP3 and key files (`.asc`), told by their extension, unchanged and up to 10 MB (audio 20 MB). They appear as tiles with a symbol and their name; a filter shows all entries, only images or only files. A field that needs an image (thumbnail, header image) offers images only.
- **Into a text:** an image is inserted with its description, a PDF or key file as a link with its name, an MP3 as a player.
- **Visible at once:** the site serves a new image only after the next build. Until then the media library, the editor and the preview fetch it from the repository (`useMediaFallback`, `tiptap-extensions/mediaImage.ts`).
- **Deleting:** before that, the usage check shows in which Markdown and YAML files of the content folder the address of the image appears.
- **Cleaning up:** “Find unused” lists up to 25 files under `uploads/` that no Markdown or YAML file of the content folder refers to, neither by their own address nor by that of a smaller version (`shared/utils/mediaUsage.ts`). All are ticked; what should stay is unticked, and the rest is removed in a single commit together with its smaller versions. Right before removing, the texts are read once more, and what is used by now stays. The next batch follows, without the files that were kept. Files outside `uploads/` are never offered: they can belong to the theme.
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
