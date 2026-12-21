const el = (id: string) => document.getElementById(id)!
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
reset()
export {}
