import type * as Monaco from 'monaco-editor'
const base = document.documentElement.dataset.base!
const el = (id: string) => document.getElementById(id)!
const sample = `import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(-4, 4, 500)
psi = np.exp(-x**2 / 2) / np.pi**0.25
print("Norme² =", np.trapezoid(psi**2, x))
plt.plot(x, psi**2, color="#3451de")
plt.xlabel("x")
plt.ylabel("Densité de probabilité")
plt.show()`
let editor: Monaco.editor.IStandaloneCodeEditor | undefined
const area = document.querySelector('textarea')!
area.value =
  (location.hash === '#python' && sessionStorage['physica.example']) ||
  localStorage['physica.draft'] ||
  sample
sessionStorage.removeItem('physica.example')
area.oninput = () => (localStorage['physica.draft'] = area.value)
const advanced = el('advanced')
const toggleEditor = el('monaco') as HTMLButtonElement
const theme = () => (document.documentElement.classList.contains('dark') ? 'vs-dark' : 'vs')
function loadMonaco(): Promise<typeof Monaco> {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = base + 'vs/loader.js'
    script.onerror = reject
    script.onload = () => {
      const amd = (window as any).require
      amd.config({ paths: { vs: base + 'vs' } })
      amd(['vs/editor/editor.main'], () => resolve((window as any).monaco), reject)
    }
    document.head.append(script)
  })
}
async function setEditor(enable: boolean, focus = false) {
  if (toggleEditor.disabled) return
  toggleEditor.disabled = true
  if (enable && !editor) {
    toggleEditor.textContent = 'Chargement…'
    try {
      const m = await loadMonaco()
      editor = m.editor.create(advanced, {
        value: area.value,
        language: 'python',
        ariaLabel: 'Code Python',
        automaticLayout: true,
        theme: theme(),
        fontSize: 14,
        fontFamily: 'DM Mono, monospace',
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        padding: { top: 15 },
        accessibilitySupport: 'auto',
        wordWrap: 'on',
        tabSize: 4,
      })
      editor.onDidChangeModelContent(() => {
        if (advanced.hidden) return
        area.value = editor!.getValue()
        localStorage['physica.draft'] = area.value
      })
      window.addEventListener('themechange', () => m.editor.setTheme(theme()))
    } catch {
      toggleEditor.textContent = 'Réessayer Monaco'
      toggleEditor.disabled = false
      localStorage.removeItem('physica.monaco')
      return
    }
  }
  if (enable && editor && editor.getValue() !== area.value) editor.setValue(area.value)
  area.hidden = enable
  advanced.hidden = !enable
  if (enable) editor?.layout()
  toggleEditor.ariaPressed = String(enable)
  toggleEditor.textContent = 'Éditeur Monaco'
  toggleEditor.disabled = false
  localStorage['physica.monaco'] = String(enable)
  if (focus) {
    if (enable) editor?.focus()
    else area.focus()
  }
}
toggleEditor.onclick = () => setEditor(!area.hidden, true)
el('sample').onclick = () => {
  area.value = sample
  editor?.setValue(sample)
  localStorage['physica.draft'] = sample
}
let worker: Worker | undefined,
  busy = false
const run = el('run'),
  res = el('result')
run.onclick = () => {
  if (busy) {
    worker?.terminate()
    worker = undefined
    busy = false
    res.innerText = 'Exécution interrompue.'
    run.innerText = 'Exécuter ▷'
    return
  }
  busy = true
  run.innerText = 'Arrêter'
  res.innerText = 'Initialisation du calcul…'
  el('plots').replaceChildren()
  worker ??= new Worker(base + 'python-worker.js')
  let output = ''
  function finish() {
    busy = false
    run.innerText = 'Exécuter ▷'
    res.innerText = output || 'Calcul terminé.'
  }
  worker.onerror = () => {
    worker = undefined
    output = 'Impossible de charger Python. Vérifiez la disponibilité hors ligne.'
    finish()
  }
  worker.onmessage = ({ data }) => {
    if (data.text !== undefined) {
      output += data.text + '\n'
      res.innerText = output
    }
    if (data.images)
      for (const str of data.images) {
        const img = new Image()
        img.src = 'data:image/png;base64,' + str
        img.alt = 'Figure Matplotlib'
        el('plots').append(img)
      }
    if (data.done) finish()
  }
  worker.postMessage(area.value)
}
type Commit = { parents: number[]; msg: string; lane: number }
let commits: Commit[], branches: Map<string, number>, active: string
const tags = new Map<string, number>()
const log: number[] = []
function record() {
  log.unshift(branches.get(active)!)
}
function reset() {
  tags.clear()
  log.length = 0
  log.push(0)
  commits = [{ parents: [], msg: 'Initial', lane: 0 }]
  branches = new Map([['main', 0]])
  active = 'main'
  drawGit('Dépôt initialisé.')
}
function drawGit(message: string) {
  const svg = el('tree')
  svg.replaceChildren()
  const lanes = [...branches.keys()]
  svg.setAttribute('width', String(Math.max(455, commits.length * 110 + 120)))
  svg.setAttribute('height', String(lanes.length * 88 + 64))
  const x = (i: number) => i * 110 + 52,
    y = (i: number) => commits[i].lane * 88 + 56
  function node(tag: string, attrs: Record<string, string | number>, label = '') {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag)
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, String(v)))
    e.textContent = label
    svg.append(e)
  }
  commits.forEach((c, i) =>
    c.parents.forEach((p) =>
      node('path', {
        d: `M${x(p)} ${y(p)} L${x(i)} ${y(i)}`,
        stroke: 'var(--blue)',
        'stroke-width': 2,
      }),
    ),
  )
  commits.forEach((c, i) => {
    node('circle', {
      cx: x(i),
      cy: y(i),
      r: 15,
      fill: branches.get(active) === i ? '#aa5704' : '#405fd3',
    })
    node('text', { x: x(i), y: y(i) + 4, 'text-anchor': 'middle', fill: 'white' }, String(i))
    node(
      'text',
      { x: x(i), y: y(i) + 36, 'text-anchor': 'middle', fill: 'currentColor' },
      c.msg.slice(0, 12),
    )
    const names = lanes.filter((l) => branches.get(l) === i)
    for (const [tag, pointer] of tags) if (pointer === i) names.push('◆ ' + tag)
    if (names.length)
      node('text', { x: x(i) - 30, y: y(i) - 27, fill: 'currentColor' }, names.join(', '))
  })
  if (commits.length > 1) svg.parentElement!.scrollLeft = svg.parentElement!.scrollWidth
  el('gitlog').innerText = 'HEAD → ' + active + ' · ' + message
}
const historyOf = (i: number, seen = new Set<number>()) => {
  if (!seen.has(i)) {
    seen.add(i)
    commits[i].parents.forEach((p) => historyOf(p, seen))
  }
  return seen
}
function command(str: string) {
  const [git, op, opt, arg] = str.trim().split(/\s+/)
  const head = branches.get(active)!
  const commit = (msg: string, parents = [head]) => {
    commits.push({ parents, msg, lane: [...branches.keys()].indexOf(active) })
    branches.set(active, commits.length - 1)
    record()
    drawGit(msg)
  }
  function resolve(ref: string): number | undefined {
    if (ref === 'HEAD') return head
    if (ref === 'HEAD~1' || ref === 'HEAD^') return commits[head].parents[0]
    const entry = /^HEAD@\{(\d+)\}$/.exec(ref)
    if (entry) return log[Number(entry[1])]
    if (/^\d+$/.test(ref) && commits[Number(ref)]) return Number(ref)
    return branches.get(ref) ?? tags.get(ref)
  }
  if (git === 'git') {
    if (op === 'reflog')
      return drawGit(log.map((c, i) => 'HEAD@{' + i + '} → ' + c + ' · ' + commits[c].msg).join('\n'))
    if (op === 'tag') {
      if (!opt) return drawGit([...tags.keys()].join(' · ') || 'Aucune étiquette.')
      if (tags.has(opt) || !/^[\w.-]{1,16}$/.test(opt))
        return drawGit('Étiquette existante ou invalide.')
      tags.set(opt, head)
      return drawGit('Étiquette ' + opt + ' sur le commit ' + head)
    }
    if (op === 'reset' && opt === '--soft') {
      const id = resolve(arg)
      if (id === undefined) return drawGit('Référence inconnue.')
      branches.set(active, id)
      record()
      return drawGit('Pointe déplacée. L’index simulé reste prêt.')
    }
    if (op === 'revert') {
      const id = resolve(opt)
      if (id === undefined || commits[id].parents.length > 1)
        return drawGit('Choisissez un commit simple.')
      return commit('Annule ' + id)
    }
    if (op === 'rebase' && branches.has(opt)) {
      const target = branches.get(opt)!
      if (historyOf(head).has(target)) return drawGit('Déjà à jour.')
      const upstream = historyOf(target)
      const replay = [...historyOf(head)].filter((c) => !upstream.has(c)).reverse()
      if (replay.some((i) => commits[i].parents.length > 1))
        return drawGit('Seules les branches linéaires sont simulées pour rebase.')
      branches.set(active, target)
      record()
      for (const id of replay) commit(commits[id].msg, [branches.get(active)!])
      return drawGit(
        'Rebase sur ' + opt + '. Les anciens commits restent visibles pour apprendre à les retrouver.',
      )
    }
    if (op === 'log')
      return drawGit(
        [...historyOf(head)]
          .sort((a, b) => b - a)
          .map((i) => i + ' ' + commits[i].msg)
          .join('\n'),
      )
    if (op === 'status') return drawGit('Index simulé prêt. Commit ' + head)
    if (op === 'branch' && !opt) return drawGit([...branches.keys()].join(' · '))
    if (op === 'branch' || op === 'switch' || op === 'checkout') {
      const create = op === 'branch' || opt === '-c' || opt === '-b',
        name = create && op !== 'branch' ? arg : opt
      if (!name || !/^[\w-]{1,24}$/.test(name)) return drawGit('Nom de branche invalide.')
      if (create && branches.has(name)) return drawGit('Branche déjà présente.')
      if (create) {
        const id = arg && op === 'branch' ? resolve(arg) : head
        if (id === undefined) return drawGit('Référence inconnue.')
        branches.set(name, id)
      }
      if (!branches.has(name)) return drawGit('Branche inconnue.')
      if (op !== 'branch') {
        active = name
        record()
      }
      return drawGit('Branche ' + name)
    }
    if (op === 'commit' && opt === '-m' && arg)
      return commit(
        str
          .split(/-m\s+/)
          .slice(1)
          .join('-m ')
          .replace(/^["']|["']$/g, ''),
      )
    if (op === 'merge' && branches.has(opt)) {
      const other = branches.get(opt)!
      if (historyOf(head).has(other)) return drawGit('Déjà à jour.')
      if (historyOf(other).has(head)) {
        branches.set(active, other)
        record()
        return drawGit('Avance rapide.')
      }
      return commit('Merge ' + opt, [head, other])
    }
  }
  drawGit('Commande non simulée ou argument invalide. Essayez les commandes ci-dessous.')
}
el('gitform').onsubmit = (e) => {
  e.preventDefault()
  command(document.querySelector<HTMLInputElement>('#gitform input')!.value)
}
el('commands')
  .querySelectorAll('button')
  .forEach((b) => (b.onclick = () => command(b.innerText)))
el('resetgit').onclick = reset
let lattice: CanvasRenderingContext2D
let chart: CanvasRenderingContext2D
const temp = el('temp') as HTMLInputElement
let timer: number | undefined,
  sweeps = 0
const n = 48,
  N = n * n,
  spins = new Int8Array(N),
  values: number[] = []
function paint(render = true) {
  let sum = 0
  spins.forEach((s, i) => {
    sum += s
    if (!render) return
    lattice.fillStyle = s === 1 ? '#3454d3' : '#f6b54d'
    lattice.fillRect((i % n) * 6, Math.floor(i / n) * 6, 6, 6)
  })
  const mag = Math.abs(sum / N)
  values.push(mag)
  if (values.length > 250) values.shift()
  if (!render) return
  chart.clearRect(0, 0, 520, 232)
  chart.font = '15px sans-serif'
  chart.fillStyle = getComputedStyle(el('chart')).color
  for (let i = 0; i < 5; i++) {
    const y = 18 + i * 47
    chart.fillText(String(1 - i * 0.25), 0, y + 4)
    chart.globalAlpha = 0.22
    chart.fillRect(40, y, 470, 1)
    chart.globalAlpha = 1
  }
  chart.strokeStyle = getComputedStyle(el('chart')).getPropertyValue('--blue')
  chart.lineWidth = 3
  chart.beginPath()
  values.forEach((v, i) => chart.lineTo(40 + 1.88 * i, 206 - 188 * v))
  chart.stroke()
  chart.fillText('Balayages', 244, 229)
  const start = Math.max(0, sweeps - 249)
  chart.fillText(String(start), 40, 229)
  chart.fillText(String(start + 249), 468, 229)
  el('values').textContent = 'Balayage ' + sweeps + ' · |m| = ' + mag.toFixed(3)
}
// Reproducible stream for comparing two temperature protocols.
let state = 42
function random() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return state / 4294967296
}
function step(render = true) {
  const temperature = temp.valueAsNumber
  for (let k = 0; k < N; k++) {
    const i = Math.floor(random() * N),
      x = i % n
    const d =
      2 *
      spins[i] *
      (spins[(i + n) % N] +
        spins[(i + N - n) % N] +
        spins[x ? i - 1 : i + n - 1] +
        spins[x === n - 1 ? i - n + 1 : i + 1])
    if (d <= 0 || random() < Math.exp(-d / temperature)) spins[i] *= -1
  }
  sweeps++
  paint(render)
}
function pause() {
  clearInterval(timer)
  timer = undefined
  el('spin').innerText = 'Démarrer'
}
el('spin').onclick = () => {
  if (timer) pause()
  else {
    timer = window.setInterval(step, 40)
    el('spin').innerText = 'Pause'
  }
}
function init() {
  pause()
  sweeps = 0
  values.length = 0
  state = (el('seed') as HTMLInputElement).valueAsNumber >>> 0
  if ((el('ordered') as HTMLInputElement).checked) spins.fill(1)
  else for (let i = 0; i < N; i++) spins[i] = random() < 0.5 ? 1 : -1
  paint()
}
el('resetspin').onclick = init
temp.oninput = () => (el('degrees').innerText = temp.value.replace('.', ','))
let firstVisit = true
window.addEventListener('themechange', () => {
  if (!firstVisit) {
    values.pop()
    paint()
  }
})
function tab() {
  const i = Math.max(0, ['#python', '#git', '#ising'].indexOf(location.hash))
  document.querySelectorAll<HTMLElement>('.lab').forEach((box, k) => (box.hidden = i !== k))
  document
    .querySelectorAll('.tabs a')
    .forEach((a, k) =>
      i === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'),
    )
  ;(el('related') as HTMLAnchorElement).href = base + 'parcours/' + 'cbg'[i] + '/'
  if (!i && !editor && localStorage['physica.monaco'] === 'true') setEditor(true)
  if (i === 1 && !commits) reset()
  if (i === 2 && firstVisit) {
    lattice = (el('lattice') as HTMLCanvasElement).getContext('2d')!
    chart = (el('chart') as HTMLCanvasElement).getContext('2d')!
    firstVisit = false
    init()
    for (let k = 1; k <= 140; k++) step(k === 140)
  }
  if (i !== 2) pause()
}
window.onhashchange = tab
tab()
