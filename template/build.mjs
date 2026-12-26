// Builds this blog with the latest state of the software.
//
// The software is a repository of its own. It expects a site in its folder
// sites/, because layers and packages are found from there. So: fetch the
// software, copy this repository into it, build, and put the result back.
//
//   node build.mjs           public site, static, into .output/public
//   node build.mjs --admin   administration with a server, into .output
//
// At Vercel, Nuxt writes the administration in the format of the host under
// .vercel/output; the script then puts it there in this folder too. The
// public site is built the same way everywhere, as static files, so that the
// rules of the host for addresses apply (vercel.json).
//
// BLOG_SOFTWARE_REPO names the repository of the software (address or path).
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const here = resolve(import.meta.dirname)
const software = join(here, '.software')
const site = 'site'
const target = join(software, 'sites', site)
const admin = process.argv.includes('--admin') || process.env.BLOG_ADMIN === '1'

const source = process.env.BLOG_SOFTWARE_REPO
if (!source) {
  console.error('BLOG_SOFTWARE_REPO is missing: the address of the repository of the software.')
  process.exit(1)
}

// What is not part of the blog or is created anew while building.
const SKIP = new Set(['.git', '.software', '.output', '.vercel', '.nuxt', '.data', 'node_modules', 'dist'])

const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' })

rmSync(software, { recursive: true, force: true })
run('git', ['clone', '--depth', '1', source, '.software'], here)

for (const entry of readdirSync(here)) {
  if (SKIP.has(entry)) continue
  cpSync(join(here, entry), join(target, entry), { recursive: true })
}

run('npm', ['ci', '--no-audit', '--no-fund'], software)
// Without this Nuxt picks the own format of a host.
if (!admin) process.env.NITRO_PRESET = 'static'
run('node', ['scripts/site.mjs', admin ? 'build' : 'generate', site, ...(admin ? ['--admin'] : [])], software)

// Depending on the host the result lies under .output or under .vercel/output.
const folders = ['.output', join('.vercel', 'output')]
const results = folders.filter(folder => existsSync(join(target, folder)))
for (const folder of folders) rmSync(join(here, folder), { recursive: true, force: true })
if (!results.length) {
  console.error('The build left no result.')
  process.exit(1)
}
// verbatimSymlinks: at Vercel, Nitro links the functions to each other with
// relative paths; without it the links would point into the copy.
for (const folder of results) cpSync(join(target, folder), join(here, folder), { recursive: true, verbatimSymlinks: true })
console.log(`Done: ${admin ? 'administration' : 'public site'} under ${results.join(' and ')}`)
