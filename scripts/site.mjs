// Starts Nuxt for a site under sites/.
//
//   node scripts/site.mjs <dev|generate|build|typecheck> [site] [--admin]
//   node scripts/site.mjs import <site> <export.xml> [--uploads <folder>]
//   node scripts/site.mjs new <name>
//
// Without a site the example `demo` is used. `--admin` adds the editor layer
// (admin instance); without it the public site is built.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const args = process.argv.slice(2)

// Commands of their own: importing a WordPress blog, starting a new site.
const TOOLS = { import: 'scripts/import-wordpress.mjs', new: 'scripts/new-site.mjs' }
if (args[0] && args[0] in TOOLS) {
  const tool = spawnSync(process.execPath, [TOOLS[args[0]], ...args.slice(1)], { stdio: 'inherit' })
  process.exit(tool.status ?? 1)
}

const admin = args.includes('--admin')
const [command, site = 'demo'] = args.filter(arg => !arg.startsWith('--'))

if (!['dev', 'generate', 'build', 'typecheck'].includes(command ?? '')) {
  console.error('Usage: node scripts/site.mjs <dev|generate|build|typecheck> [site] [--admin]')
  process.exit(1)
}
if (!existsSync(`sites/${site}/nuxt.config.ts`)) {
  console.error(`No site under sites/${site}.`)
  process.exit(1)
}

const result = spawnSync('npx', ['nuxi', command, `sites/${site}`], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, ...(admin ? { BLOG_ADMIN: '1' } : {}) }
})
process.exit(result.status ?? 1)
