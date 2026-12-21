import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
const icons = []
for (const size of [192, 512]) {
  const src = 'icon-' + size + '.png'
  await sharp('public/atom.svg', { density: 1200 })
    .resize(size - 32)
    .extend({ top: 16, bottom: 16, left: 16, right: 16, background: 'white' })
    .flatten({ background: 'white' })
    .png()
    .toFile('dist/' + src)
  icons.push({ src, sizes: size + 'x' + size, type: 'image/png' })
}
writeFileSync(
  'dist/manifest.webmanifest',
  JSON.stringify({
    name: 'Physica · Physique numérique',
    short_name: 'Physica',
    lang: 'fr',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#f7f8fb',
    theme_color: '#172750',
    icons,
  }),
)
const hash = createHash('sha256')
const urls = []
for (const f of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!f.isFile() || f.name === 'sw.js' || /\.(ttf|woff)$/.test(f.name)) continue
  const file = f.parentPath + '/' + f.name
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 24)
  hash.update(file).update(digest)
  urls.push(['./' + file.slice(5).replace(/index.html$/, ''), digest])
}
const sw = readFileSync('scripts/sw.js', 'utf8')
const id = hash.update(sw).digest('hex').slice(0, 16)
writeFileSync('dist/sw.js', 'const version="' + id + '", urls=' + JSON.stringify(urls) + ';\n' + sw)
console.log(urls.length + ' ressources hors ligne')
