import type * as Monaco from 'monaco-editor'
const base = document.documentElement.dataset.base!
const el = (id: string) => document.getElementById(id)!
let editor: Monaco.editor.IStandaloneCodeEditor | undefined
const area = document.querySelector('textarea')!
const sample = area.defaultValue
const example = location.hash === '#python' && sessionStorage['physica.example']
const initial = example || localStorage['physica.draft']
if (initial) area.value = initial
if (example) sessionStorage.removeItem('physica.example')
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
let stopIsing: (() => void) | undefined
const panels = [...document.querySelectorAll<HTMLElement>('.lab')]
const tabs = [...document.querySelectorAll<HTMLAnchorElement>('.tabs a')]
let current = 0

async function tab() {
  const i = Math.max(
    0,
    tabs.findIndex((a) => a.hash === location.hash),
  )
  if (current === i) return
  current = i
  stopIsing?.()
  const status = el('lab-status')
  status.textContent = ''
  if (i && !panels[i].dataset.ready) {
    status.textContent = 'Chargement de l’atelier…'
    try {
      if (i === 1) await import('./lab-git')
      else stopIsing = (await import('./lab-ising')).pause
      panels[i].dataset.ready = 'true'
    } catch {
      if (current === i) status.textContent = 'Atelier indisponible. Rechargez la page pour réessayer.'
      return
    }
    if (current !== i) return
    status.textContent = ''
  }
  panels.forEach((box, k) => (box.hidden = i !== k))
  tabs.forEach((a, k) =>
    i === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'),
  )
  ;(el('related') as HTMLAnchorElement).href = base + 'parcours/' + 'cbg'[i] + '/'
  if (!i && !editor && localStorage['physica.monaco'] === 'true') setEditor(true)
}
window.onhashchange = tab
if (location.hash === '#git' || location.hash === '#ising') tab()
else if (localStorage['physica.monaco'] === 'true') setEditor(true)
