# Setting up a blog, step by step

From nothing to a running blog with its own administration.

In other languages: [Deutsch](setup.de.md) · [Français](setup.fr.md) · [Italiano](setup.it.md) · [Español](setup.es.md) · [Nederlands](setup.nl.md) · [Polski](setup.pl.md) · [Português](setup.pt.md) · [Svenska](setup.sv.md) · [Čeština](setup.cs.md). English and German are maintained by the author; the others are machine translations that no native speaker has reviewed yet. Where they differ, this file counts.

At the end you have:

- a **repository** on GitHub that holds your texts, images and settings,
- a **public site**, served as static files,
- an **administration** under a second address, where you write and upload.

The steps use GitHub for the repository and Vercel for hosting, both in their free plans. What costs money is only a domain of your own, and that is optional. Other hosts work too; the public site is plain static files, the administration needs a host that runs Node.

Plan about an hour. You need to be comfortable with a terminal for part 2 and part 3; everything after that happens in the browser.

## What you need

| | For what |
|---|---|
| A computer with [Node.js](https://nodejs.org) 22.5 or later and [Git](https://git-scm.com) | creating the blog and trying it out locally |
| An e-mail address | the two accounts |
| Optional: the export of a WordPress blog | taking over an existing blog (part 3) |

Check the two programs in a terminal:

```bash
node --version
git --version
```

## Part 1: The GitHub account

1. Open <https://github.com/signup> and create an account. The account name appears in the address of your repository, not on the blog.
2. Confirm the e-mail address.
3. Switch on two-factor authentication ("Settings" → "Password and authentication"). Whoever gets into this account can change the blog.

If several people write for the blog, each of them needs an account of their own. They are invited in part 7.

## Part 2: Create the blog on your computer

1. Fetch the software and install its packages:

   ```bash
   git clone <address of this repository> blog
   cd blog
   npm install
   ```

2. Create your blog. The name is only the name of the folder; use lower case letters, digits and hyphens:

   ```bash
   node scripts/site.mjs new myblog
   ```

   This creates `sites/myblog` with everything a blog needs, filled with the example content.

3. Start it:

   ```bash
   npm run dev -- myblog
   ```

   The blog is at <http://localhost:3200>, the administration at <http://localhost:3200/admin>. Without a repository configured, the administration only shows the content and does not save. Stop the server with Ctrl+C.

4. Make it yours, in `sites/myblog`:

   | File | What to change |
   |---|---|
   | `content/settings.yml` | title, tagline, menu, channels, footer. Leave `url` empty until you know the address of the site (part 5). |
   | `nuxt.config.ts` | `defaultLocale`: the language of the blog (`en`, `de`, `fr`, `it`, `es`, `nl`, `pl`, `pt`, `sv`, `cs`) |
   | `public/images/` | header image and icon; their paths are in `settings.yml` |
   | `content/posts/`, `content/pages/`, `content/sidebar/` | delete the examples you do not want |

   The README of the software describes every file and field.

## Part 3 (optional): Take over a WordPress blog

1. In WordPress: "Tools" → "Export" → "All content" → "Download Export File". You get one XML file.
2. Copy the folder `wp-content/uploads` from the server of the old blog to your computer (by SFTP, or through the file manager of your host). Without it the texts are imported, but the images keep pointing at the old blog.
3. Remove the example posts and pages (`sites/myblog/content/posts/*`, `sites/myblog/content/pages/*`), unless you want to keep them.
4. Look first at what would happen, then import:

   ```bash
   node scripts/site.mjs import myblog path/to/export.xml --uploads path/to/uploads --dry-run
   node scripts/site.mjs import myblog path/to/export.xml --uploads path/to/uploads
   ```

What the import does:

- Posts and pages become Markdown files. A post keeps its number; its new address is `/<number>/<slug>/`. Links between your posts, to pages, categories and tags are rewritten to the new addresses.
- Drafts, private and scheduled entries become drafts. Sticky posts become pinned posts.
- Categories keep their tree (`content/categories.yml`); tags are taken over as they are.
- Every file of the media library is copied to `public/uploads/<year>/<month>/`. JPEG, PNG and WebP are converted to AVIF and get narrower versions for small screens, exactly as an upload in the administration does. With `--keep-originals` the files stay in their own format and only get the narrower versions.
- The thumbnails WordPress made (`photo-300x200.jpg`) are not taken over; references to them lead to the original. If an original is gone, the widest thumbnail stands in.
- Nothing that exists is overwritten. If the run is interrupted, start it again: it continues where it stopped. With thousands of images the conversion takes a while.

What it does not do:

- Comments, users, menus, widgets and theme settings are not imported. Build the menu in `content/settings.yml` and the sidebar under `content/sidebar/`.
- Shortcodes of plugins (forms, sliders and the like) stay in the text as they are. `[caption]` and `[gallery]` are converted.
- Embedded players become a plain link to the video.

Afterwards read `sites/myblog/.data/import-report.txt`: it lists missing files, texts with leftover shortcodes and everything that was skipped. Then start the blog (`npm run dev -- myblog`) and look through it.

If the old blog had a different address scheme than `/<number>/<slug>/`, old links from other sites will not find the posts any more. Redirects for them are a matter of the host (on Vercel: `redirects` in `vercel.json`).

## Part 4: Put the blog into its own repository

Your blog and the software are separate repositories. The software ignores everything under `sites/` except the example, so `sites/myblog` can be a repository of its own.

1. On GitHub: "+" → "New repository". Give it a name, choose **Private** or Public, and create it **without** README, `.gitignore` or license. A private repository keeps drafts and the history of your texts to yourself.
2. In a terminal:

   ```bash
   cd sites/myblog
   git init -b main
   git add .
   git commit -m "Start of the blog"
   git remote add origin https://github.com/<account>/<repository>.git
   git push -u origin main
   ```

   Git asks for your sign-in on the first push. On GitHub's side that is a browser window or a personal access token, not your password.

A repository on GitHub should stay below about 1 GB, and a single file below 100 MB. A blog with many thousand images can reach that; `--keep-originals` makes it larger.

## Part 5: The public site at Vercel

1. Open <https://vercel.com/signup>, choose the **Hobby** plan and "Continue with GitHub". Allow Vercel to see the repository of your blog (only that one is needed).
2. "Add New…" → "Project" → import the repository of the blog.
3. Before the first deployment, set:

   | Setting | Value |
   |---|---|
   | Project Name | for example `myblog`; it becomes part of the address |
   | Framework Preset | Other |
   | Build Command | `npm run build` |
   | Output Directory | `.output/public` |
   | Environment Variables | `BLOG_SOFTWARE_REPO` = the address of the software repository (the one you cloned in part 2) |

4. "Deploy". The build fetches the software, builds your blog with it and takes a few minutes; a large imported blog takes longer.
5. The site is now at `https://<project name>.vercel.app`. Enter that address as `url` in `content/settings.yml`, commit and push. The pages need it for their canonical address and for the pictures shown when a link is shared.
6. "Settings" → "Git" → "Ignored Build Step" → "Custom": `node ignore-build.mjs`. From then on saving a draft or uploading an image does not rebuild the site.

Every push to `main` now publishes. That is also how the administration publishes: saving there is a commit.

## Part 6: The GitHub App for signing in

The administration signs people in through GitHub and saves with their rights. For that it needs a GitHub App, created once in the account that owns the repository of the blog.

Decide on the address of the administration first: the project name you will give it in part 7, for example `myblog-admin`, gives `https://myblog-admin.vercel.app`. Pick a name that does not point to the blog if you do not want the two to be connected.

1. On GitHub: your picture → "Settings" → "Developer settings" → "GitHub Apps" → "New GitHub App".
2. "GitHub App name": any free name. "Homepage URL": the address of your blog.
3. "Callback URL": `https://<address of the administration>/auth/github`. For development add a second one: `http://localhost:3200/auth/github`.
4. Leave "Expire user authorization tokens" switched on.
5. "Webhook": switch "Active" off.
6. "Permissions" → "Repository permissions" → "Contents": **Read and write**. Nothing else.
7. "Where can this GitHub App be installed?": "Only on this account". Create the app.
8. On the page of the app, note the **Client ID**, then "Generate a new client secret" and copy the secret at once; it is shown only one time.
9. "Install App" → install it for your account, "Only select repositories" → the repository of the blog.

## Part 7: The administration at Vercel

A second project at Vercel, from the same repository.

1. "Add New…" → "Project" → import the repository of the blog again.
2. Set:

   | Setting | Value |
   |---|---|
   | Project Name | the name you chose in part 6, for example `myblog-admin` |
   | Framework Preset | Other |
   | Build Command | `npm run build:admin` |
   | Output Directory | leave empty |

3. Environment variables:

   | Variable | Value |
   |---|---|
   | `BLOG_SOFTWARE_REPO` | the address of the software repository |
   | `NUXT_PUBLIC_EDITOR_REPOSITORY` | `<account>/<repository>` of your blog |
   | `NUXT_OAUTH_GITHUB_CLIENT_ID` | the client ID of the GitHub App |
   | `NUXT_OAUTH_GITHUB_CLIENT_SECRET` | the client secret of the GitHub App |
   | `NUXT_SESSION_PASSWORD` | a random string of at least 32 characters |
   | `NUXT_APP_SECRET` | another random string of at least 32 characters |

   A random string comes from `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. Run it twice, so that the two differ.

4. "Deploy".
5. "Settings" → "Git" → "Ignored Build Step" → "Custom":

   ```bash
   git diff --quiet HEAD^ HEAD -- build.mjs nuxt.config.ts content.config.ts package.json vercel.json theme software.json
   ```

   The administration reads and writes the texts at GitHub directly and does not have to be rebuilt when you save.

6. Open `https://<address of the administration>/admin` and sign in with GitHub. Whoever can write to the repository of the blog gets in.

**More writers:** in the repository of the blog, "Settings" → "Collaborators" → "Add people". They sign in at the administration with their own GitHub account. `NUXT_EDITOR_ALLOWED_USERS` (account names, separated by commas) narrows access further.

## Part 8: Check that everything works

| Check | Expected |
|---|---|
| Open the public site | your posts, header image, menu |
| Search for a word from the middle of a post | the post is found |
| Sign in at the administration | the list of posts |
| Create a post as a draft and save | a commit in the repository; the public site does not change and does not rebuild |
| Publish it | Vercel builds; a few minutes later the post is on the site |
| Upload an image in the media library | the image appears there, as AVIF |
| Search in the administration | finds published posts and drafts |

## Part 9 (optional): A domain of your own

1. Register a domain at a registrar of your choice.
2. In the Vercel project of the public site: "Settings" → "Domains" → add the domain. Vercel shows the DNS records to enter at the registrar.
3. When the domain answers, change `url` in `content/settings.yml` to it, commit and push.
4. Remove the `.vercel.app` address from "Domains" if you do not want the blog to be reachable twice.

The administration can keep its `.vercel.app` address. If you change it, change the callback URL in the GitHub App too.

## Keeping it up to date

- **New version of the software:** the public site picks it up with its next build. The administration does not rebuild on its own: in its Vercel project, open the latest deployment → "Redeploy". The administration notices a new version itself: whoever is signed in sees a notice with a button. The button writes the new state into `software.json` of your blog, and that commit rebuilds the administration; the file therefore belongs in the list of its "Ignored Build Step" (part 7).
- **Working locally:** keep the clone of the software, and your blog under `sites/`. `git pull` in both. For signing in locally, copy `.env.example` of your blog to `.env` and fill it in.
- **A look of your own:** copy `themes/default` of the software into your blog as `theme/` and name it in `nuxt.config.ts` (the comment there says how). The README section "Creating a theme" lists what a theme provides.

## When something goes wrong

| What you see | Cause |
|---|---|
| Build fails with "BLOG_SOFTWARE_REPO is missing" | the environment variable is not set in that Vercel project |
| Sign-in ends with "redirect_uri is not associated with this application" | the callback URL in the GitHub App is not exactly `https://<address of the administration>/auth/github` |
| Every page of the administration shows a server error, the log says `appSecret is not set` | `NUXT_APP_SECRET` is missing |
| "Not allowed" when loading the posts | `NUXT_PUBLIC_EDITOR_REPOSITORY` names another repository than the one the GitHub App is installed for, or the account cannot write to it |
| Posts do not load in the administration after adding `trailingSlash` to `vercel.json` | remove it: it also redirects the requests the administration sends to GitHub |
| A newly uploaded image answers with 404 on the public site | it goes online with the next build, that is when something published uses it |
| The search of the administration says the index is not available | `url` in `settings.yml` is empty or wrong, or the public site has not been built since |
