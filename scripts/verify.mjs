import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const root = new URL('https://example.test' + (process.env.BASE_PATH || '/').replace(/\/?$/, '/'))
const files = readdirSync('dist', { recursive: true })
const html = files.filter((f) => f.endsWith('.html'))
let n = 0
for (const f of html) {
  const txt = readFileSync('dist/' + f, 'utf8')
  for (const match of txt.matchAll(/\b(?:src|href|data-art|srcset)="([^"]+)"/g)) {
    const url = new URL(match[1], new URL(f, root))
    if (url.origin !== root.origin) continue
    assert.ok(url.href.startsWith(root.href), f + ' : hors base ' + url)
    const target = join(
      'dist',
      url.pathname.slice(root.pathname.length),
      url.pathname.endsWith('/') ? 'index.html' : '',
    )
    assert.ok(existsSync(target), f + ' → ' + target)
    n++
  }
  assert.ok(!txt.includes('katex-error'), f + ': erreur KaTeX')
  if (f.startsWith('cours/')) {
    assert.equal(txt.match(/<h2 id="s\d"/g)?.length, 10, f)
    assert.ok(txt.includes('data-ok="true"') && txt.includes('data-ok="false"'), f)
    assert.ok(txt.includes('class="astro-code'), f)
  }
}
const index = JSON.parse(readFileSync('dist/search.json', 'utf8'))
assert.equal(index.length, html.length - 4)
assert.equal(index.filter((d) => d.text).length, readdirSync('src/lessons').length)
console.log(html.length + ' pages, ' + n + ' liens et ressources internes vérifiés.')
