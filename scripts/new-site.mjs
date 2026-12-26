// Starts a new blog under sites/<name>: the files a blog needs in its own
// repository (`template/`) plus the content and images of the example, to be
// replaced by your own.
//
//   node scripts/site.mjs new <name>
import { cpSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [name] = process.argv.slice(2)
if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.error('Usage: node scripts/site.mjs new <name>   (lower case letters, digits and hyphens)')
  process.exit(1)
}
const target = join('sites', name)
if (existsSync(target)) {
  console.error(`${target} exists already.`)
  process.exit(1)
}

cpSync('template', target, { recursive: true })
// Stored without the dot, so that they do not act on the software itself.
for (const file of ['gitignore', 'gitattributes']) renameSync(join(target, file), join(target, `.${file}`))
renameSync(join(target, 'env.example'), join(target, '.env.example'))
cpSync(join('sites', 'demo', 'content'), join(target, 'content'), { recursive: true })
cpSync(join('sites', 'demo', 'public'), join(target, 'public'), { recursive: true })

const manifest = join(target, 'package.json')
writeFileSync(manifest, readFileSync(manifest, 'utf8').replace('"my-blog"', JSON.stringify(name)))

console.log(`Created ${target}.
Next: npm run dev -- ${name}
The folder becomes a repository of its own (git init); see docs/setup.md.`)
