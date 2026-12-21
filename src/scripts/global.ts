const doc = document.documentElement
const base = doc.dataset.base!
const total = Number(doc.dataset.count) || 1
const get = (key: string): string[] => {
  try {
    const arr = JSON.parse(localStorage.getItem('physica.' + key) || '[]')
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}
const save = (key: string, data: string[]) =>
  localStorage.setItem('physica.' + key, JSON.stringify(data))
const el = (id: string) => document.getElementById(id)!
const theme = el('theme')
theme.ariaPressed = String(doc.classList.contains('dark'))
theme.onclick = () => {
  const dark = doc.classList.toggle('dark')
  theme.ariaPressed = String(dark)
  localStorage['physica.theme'] = dark ? 'dark' : 'light'
  window.dispatchEvent(new Event('themechange'))
}
el('toggle').onclick = () => (el('toggle').ariaExpanded = String(el('menu').classList.toggle('open')))
el('menu').onclick = () => {
  el('menu').classList.remove('open')
  el('toggle').ariaExpanded = 'false'
}
const dialog = el('find') as HTMLDialogElement
const input = dialog.querySelector('input')!
dialog.querySelector('button')!.onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientY < dialog.getBoundingClientRect().top) dialog.close()
}
const normalize = (q: string) =>
  q.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/c\+\+/g, 'cplusplus')
async function makeIndex() {
  const [{ Index }, res] = await Promise.all([import('flexsearch'), fetch(base + 'search.json')])
  const index = new Index({ tokenize: 'forward' })
  const docs: { label: string; href: string; text: string; track: string }[] = await res.json()
  docs.forEach((d, i) => index.add(i, normalize(d.label + ' ' + d.track + ' ' + d.text)))
  return { index, docs }
}
let db: ReturnType<typeof makeIndex> | undefined
async function find() {
  const target = el('results')
  if (!db) target.innerText = 'Chargement…'
  try {
    const { index, docs } = await (db ??= makeIndex())
    const q = normalize(input.value.trim())
    const ids = q
      ? index
          .search(q, { limit: 30 })
          .sort(
            (a, b) =>
              Number(normalize(docs[Number(b)].label).includes(q)) -
              Number(normalize(docs[Number(a)].label).includes(q)),
          )
      : docs.map((_, i) => i).filter((i) => !docs[i].text)
    target.replaceChildren()
    if (!ids.length) target.innerText = 'Aucun résultat. Essayez un autre mot-clé.'
    for (const id of ids) {
      const { label, href, track } = docs[Number(id)]
      const a = document.createElement('a')
      a.href = href
      a.innerText = label
      const s = document.createElement('small')
      s.innerText = track
      a.append(s)
      target.append(a)
    }
  } catch {
    db = undefined
    target.innerText = 'Index indisponible. Réessayez une fois connecté.'
  }
}
el('search').onclick = () => {
  dialog.showModal()
  input.focus()
  find()
}
input.oninput = find
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    el('search').click()
  }
  if (dialog.open) {
    const links = [input, ...dialog.querySelectorAll('a')]
    const i = links.indexOf(document.activeElement as HTMLAnchorElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      links[(i + (e.key === 'ArrowUp' ? -1 : 1) + links.length) % links.length].focus()
    }
    if (e.key === 'Enter' && i === 0) links[1]?.click()
  }
})
function update() {
  const fav = get('fav')
  const done = get('done')
  if (el('saved-lessons')) {
    if (fav.length) {
      import('./favorites').then(({ render }) => render(get('fav'), get('done')))
    } else {
      el('saved-tracks').replaceChildren()
      el('saved-lessons').replaceChildren()
      el('empty').hidden = false
    }
    return
  }
  const percent = Math.round((done.length / total) * 100)
  document.querySelectorAll<HTMLElement>('[data-progress]').forEach((n) => {
    if (n.textContent === percent + ' %') return
    n.style.setProperty('--progress', percent + '%')
    n.textContent = percent + ' %'
  })
  document.querySelectorAll<HTMLElement>('[data-fav]').forEach((n) => {
    const selected = fav.includes(n.dataset.fav!)
    if (n.ariaPressed === String(selected)) return
    n.ariaPressed = String(selected)
    const label = selected ? 'Retirer des favoris' : 'Ajouter aux favoris'
    n.setAttribute('aria-label', n.getAttribute('aria-label')!.replace(n.title, label))
    n.title = label
  })
  document
    .querySelectorAll<HTMLElement>('[data-lesson]')
    .forEach((n) => n.classList.toggle('done', done.includes(n.dataset.lesson!)))
  document.querySelectorAll<HTMLProgressElement>('progress[data-track]').forEach((n) => {
    const count = done.filter((id) => id.startsWith(n.dataset.track!)).length
    if (count === n.value) return
    n.value = count
    n.nextElementSibling!.textContent = n.value + ' / ' + n.max
  })
  const finish = el('finish')
  if (finish) {
    const id = finish.dataset.id!

    const ok = done.includes(id)
    finish.ariaPressed = String(ok)
    finish.innerText = ok ? '✓ Leçon terminée · Annuler' : 'Marquer comme terminée'
  }
  const resume = el('resume') as HTMLAnchorElement
  if (resume && localStorage['physica.last']) {
    const order = resume.dataset.order!.split(',')
    const last = localStorage['physica.last']
    const next =
      order.slice(order.indexOf(last)).find((id) => !done.includes(id)) ||
      order.find((id) => !done.includes(id))
    if (next) {
      resume.href = base + 'cours/' + next + '/'
      resume.querySelector('span')!.textContent = 'Reprendre'
    } else {
      resume.href = base + 'progression/'
      resume.querySelector('span')!.textContent = 'Voir le bilan'
    }
  }
}
document.addEventListener('click', (event) => {
  const n = (event.target as Element).closest<HTMLElement>('[data-fav], #finish')
  if (!n) return
  const key = n.dataset.fav ? 'fav' : 'done'
  const id = n.dataset.fav || n.dataset.id!
  const old = get(key)
  save(key, old.includes(id) ? old.filter((x) => x !== id) : [...old, id])
  update()
})
if (el('finish')) localStorage['physica.last'] = el('finish').dataset.id
window.addEventListener('pageshow', (e) => {
  if (e.persisted) update()
})
window.addEventListener('storage', (event) => {
  if (!event.key || ['physica.done', 'physica.fav', 'physica.last'].includes(event.key)) update()
})
// The static pages already contain the initial state for a first visit.
if (localStorage['physica.done'] || localStorage['physica.fav'] || localStorage['physica.last'])
  update()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  el('offline').textContent = 'Préparation du mode hors ligne…'
  const install = () =>
    navigator.serviceWorker
      .register(base + 'sw.js')
      .then(async (reg) => {
        reg.installing?.addEventListener('statechange', (e) => {
          if ((e.target as ServiceWorker).state === 'redundant' && !reg.active)
            el('offline').textContent = 'Téléchargement incomplet. Rechargez en ligne.'
        })
        await navigator.serviceWorker.ready
        el('offline').textContent = '✓ Disponible hors ligne'
      })
      .catch(() => (el('offline').textContent = 'Mode hors ligne indisponible'))
  // Give the first screen priority over the precache queue.
  const ready = () =>
    window.requestIdleCallback ? window.requestIdleCallback(install, { timeout: 1000 }) : install()
  if (document.readyState === 'complete') ready()
  else window.addEventListener('load', ready, { once: true })
}
