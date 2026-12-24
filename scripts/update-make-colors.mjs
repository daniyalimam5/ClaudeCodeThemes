// Copies make-colors.js and make-colors.d.ts from Claude Code's
// plugin-authoring kit into plugin/hooks/, unchanged.
//
//   node scripts/update-make-colors.mjs <folder that holds make-colors.js>
//
// Run it when Claude Code updates, since an old copy falls behind the design
// system, then run the tests. The Studio imports the same file, so there is
// nothing else to copy.
import { copyFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const from = process.argv[2]

if (!from) {
  console.error('Usage: node scripts/update-make-colors.mjs <folder that holds make-colors.js>')
  process.exit(1)
}

for (const name of ['make-colors.js', 'make-colors.d.ts']) {
  const source = join(from, name)

  if (!existsSync(source)) {
    console.error(`Not found: ${source}`)
    process.exit(1)
  }
  copyFileSync(source, join(root, 'plugin', 'hooks', name))
  console.log(`Copied ${name}`)
}

console.log('Now run: node --test tests/*.test.mjs')
