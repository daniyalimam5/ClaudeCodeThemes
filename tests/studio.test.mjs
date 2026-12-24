// A static check of the Studio: every relative import resolves (so it works
// from a GitHub Pages subpath), it makes no outside requests, and it never
// writes HTML from strings.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const docs = join(root, 'docs')
const jsFiles = readdirSync(join(docs, 'js')).filter(f => f.endsWith('.js')).map(f => join(docs, 'js', f))

function importsOf(file, seen = new Set()) {
  if (seen.has(file)) return seen
  seen.add(file)
  const text = readFileSync(file, 'utf8')
  for (const m of text.matchAll(/(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]/g)) {
    const spec = m[1]
    assert.ok(spec.startsWith('.'), `${file}: "${spec}" must be a relative path`)
    const target = resolve(dirname(file), spec)
    assert.ok(existsSync(target), `${file}: "${spec}" does not exist`)
    importsOf(target, seen)
  }
  return seen
}

test('every import resolves, relative only, inside the repository', () => {
  const all = new Set()
  for (const file of jsFiles) for (const f of importsOf(file)) all.add(f)
  for (const f of all) assert.ok(f.startsWith(root), `${f} is outside the repository`)
  assert.ok([...all].some(f => f.includes(join('plugin', 'hooks', 'shared'))), 'the Studio uses the shared theme source')
})

test('the browser modules load (syntax and imports), touching no DOM until started', async () => {
  for (const name of ['dom.js', 'preview.js', 'gallery.js', 'maker.js', 'trace-core.js']) {
    const mod = await import(join(docs, 'js', name))
    assert.ok(Object.keys(mod).length > 0, `${name} exports something`)
  }
})

test('the page loads only its own files', () => {
  const html = readFileSync(join(docs, 'index.html'), 'utf8')
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const url = m[1]
    if (url.startsWith('#')) continue
    if (url.startsWith('https://github.com/')) continue // a plain link, not a request
    if (url === 'https://www.linkedin.com/in/daniyalimam') continue // the maker's credit, a plain link
    assert.ok(!/^[a-z]+:|^\/\//i.test(url), `outside reference: ${url}`)
    assert.ok(existsSync(join(docs, url)), `missing file: ${url}`)
  }
  assert.match(html, /Content-Security-Policy/)
  assert.match(html, /not affiliated with or endorsed by Anthropic/)
  assert.doesNotMatch(html, /<script(?![^>]*type="module"[^>]*src=)/, 'no inline scripts')
})

test('no analytics, cookies, fetches or HTML from strings', () => {
  const sources = [...jsFiles, join(docs, 'css', 'studio.css')]
  for (const file of sources) {
    const text = readFileSync(file, 'utf8')
    assert.doesNotMatch(text, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, `${file} writes HTML`)
    assert.doesNotMatch(text, /document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|https?:\/\/(?!www\.w3\.org)/, `${file} reaches out`)
    assert.doesNotMatch(text, /@import|url\(\s*['"]?https?:/, `${file} loads outside CSS`)
  }
})

test('the root page sends visitors to the Studio', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8')
  assert.match(html, /url=docs\//)
  assert.ok(existsSync(join(root, '.nojekyll')))
})
