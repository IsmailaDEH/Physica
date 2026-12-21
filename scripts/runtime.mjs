import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
const dir = 'public/runtime/'
mkdirSync(dir, { recursive: true })
const version = '0.27.7'
const base = 'node_modules/pyodide/'
if (existsSync(base)) {
  for (const file of [
    'pyodide-lock.json',
    'pyodide.asm.wasm',
    'pyodide.js',
    'pyodide.asm.js',
    'python_stdlib.zip',
  ])
    cpSync(base + file, dir + file)
  for (const file of [
    'loader.js',
    'editor',
    'base',
    'basic-languages/python',
    'basic-languages/monaco.contribution.js',
  ])
    if (existsSync('node_modules/monaco-editor/min/vs/' + file))
      cpSync('node_modules/monaco-editor/min/vs/' + file, 'public/vs/' + file, { recursive: true })
}
const db = JSON.parse(readFileSync(dir + 'pyodide-lock.json')).packages
const seen = new Set()
function dependency(name) {
  if (seen.has(name)) return
  seen.add(name)
  const { depends, file_name, sha256 } = db[name]
  depends.forEach(dependency)
  const path = dir + file_name
  const valid = () =>
    existsSync(path) && createHash('sha256').update(readFileSync(path)).digest('hex') === sha256
  if (!valid()) {
    console.log(file_name)
    for (const prefix of [
      'https://cdn.jsdelivr.net/pyodide/v' + version + '/full/',
      'https://pyodide.org/en/' + version + '/_static/',
    ]) {
      try {
        execFileSync('curl', ['-fsSL', '--retry', '2', prefix + file_name, '-o', path])
        if (valid()) break
      } catch {}
    }
    if (!valid()) throw Error(file_name)
  }
}
;['numpy', 'matplotlib', 'scipy', 'sympy', 'sqlite3', 'pandas'].forEach(dependency)
