// Decides for Vercel whether the public site has to be built again. Entered
// in the settings of the project as "Ignored Build Step":
//
//   node ignore-build.mjs
//
// If the script ends with 0, Vercel skips the build; with 1 it builds.
//
// No build is needed as long as nothing changes on the public site:
// - a draft is created, saved or deleted (`draft: true`),
// - a file is newly uploaded to the media library. It goes online with the
//   next build, that is as soon as something published uses it,
// - `software.json` changes: the signal that rebuilds the administration
//   for a new version of the software. The public site takes the latest
//   state of the software with every build anyway.
//
// Everything else builds, also in doubt: rather one build too many than a
// change that does not appear.
import { execFileSync } from 'node:child_process'

const DRAFTABLE = /^content\/(posts|pages)\/[^/]+\.md$/
const UPLOAD = /^public\/uploads\//
const SOFTWARE = 'software.json'

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] })
}

function build(reason) {
  console.log(`Building: ${reason}`)
  process.exit(1)
}

/** The state the site showed last; otherwise the commit before this one. */
function baseCommit() {
  const deployed = process.env.VERCEL_GIT_PREVIOUS_SHA
  if (deployed) {
    try {
      git('cat-file', '-e', `${deployed}^{commit}`)
      return deployed
    }
    catch {
      // That state lies outside of what Vercel checked out.
    }
  }
  return 'HEAD^'
}

/** Whether the file is a draft in that state. */
function isDraft(commit, path) {
  let text
  try {
    text = git('show', `${commit}:${path}`)
  }
  catch {
    return false
  }
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  return !!head && /^draft:\s*true\s*$/m.test(head[1])
}

const base = baseCommit()
let listing
try {
  listing = git('diff', '--name-status', '--no-renames', '-z', base, 'HEAD')
}
catch {
  build('no state to compare with')
}

const parts = listing.split('\0').filter(Boolean)
for (let index = 0; index < parts.length; index += 2) {
  const status = parts[index]
  const path = parts[index + 1]
  if (path === SOFTWARE) continue
  if (UPLOAD.test(path)) {
    if (status === 'A') continue
    build(`${path} (media library, changed or deleted)`)
  }
  if (DRAFTABLE.test(path)) {
    const before = status === 'A' || isDraft(base, path)
    const after = status === 'D' || isDraft('HEAD', path)
    if (before && after) continue
    build(`${path} (published)`)
  }
  build(path)
}

console.log('No build needed: only drafts, new files of the media library or the signal for the administration.')
process.exit(0)
